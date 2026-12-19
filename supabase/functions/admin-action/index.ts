import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const ALLOWED_TABLES = new Set([
  "place_edits",
  "custom_places",
  "content_edits",
  "custom_content",
  "school_edits",
  "site_settings",
  "gyeongnam_edits",
  "quiz_questions",
  "error_reports",
  "place_requests",
]);

// ── 비밀번호 시도 제한 ────────────────────────────────────
// 같은 주소에서 10분 안에 10번 틀리면 잠시 막는다. 막힌 동안에는 맞는 비밀번호도 받지 않는다.
// 함수 인스턴스 메모리에만 두므로 인스턴스가 여러 개면 그만큼 느슨해진다. 긴 비밀번호를 대신하지는 못한다.
const FAIL_WINDOW_MS = 10 * 60_000;
const MAX_FAILS = 10;
const fails = new Map<string, number[]>();

function clientKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for") ?? "";
  return fwd.split(",")[0].trim() || "unknown";
}

function recentFails(key: string): number[] {
  const now = Date.now();
  const recent = (fails.get(key) ?? []).filter((t) => now - t < FAIL_WINDOW_MS);
  if (recent.length) fails.set(key, recent);
  else fails.delete(key);
  return recent;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function sanitizeSiteSettings(row: any) {
  if (row && row.key === "site_info" && row.value) {
    let v = row.value;
    if (typeof v === "string") {
      try { v = JSON.parse(v); } catch { /* keep as is */ }
    }
    if (v && typeof v === "object") {
      const { devEmail: _drop, ...rest } = v;
      row.value = rest;
    }
  }
  return row;
}

function sanitize(table: string, row: any) {
  if (!row) return row;
  if (table === "site_settings") return sanitizeSiteSettings(row);
  return row;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { password, action } = body ?? {};

    const expected = Deno.env.get("ADMIN_PASSWORD");
    if (!expected) return json({ error: "Admin password not configured" }, 500);
    const key = clientKey(req);
    const recent = recentFails(key);
    if (recent.length >= MAX_FAILS) return json({ error: "Too many attempts" }, 429);
    if (typeof password !== "string" || password !== expected) {
      if (fails.size > 5000) for (const k of [...fails.keys()]) recentFails(k);
      fails.set(key, [...recent, Date.now()]);
      return json({ error: "Unauthorized" }, 401);
    }
    fails.delete(key);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    if (action === "verify") {
      return json({ ok: true });
    }

    if (action === "upload") {
      const { folder, filename, contentType, base64 } = body;
      const safeFolder = String(folder || "misc").replace(/[^a-zA-Z0-9_-]/g, "_");
      const safeName = String(filename || `${Date.now()}.bin`).replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${safeFolder}/${safeName}`;
      const bin = Uint8Array.from(atob(String(base64 || "")), (c) => c.charCodeAt(0));
      const { error } = await admin.storage.from("app-images").upload(path, bin, {
        contentType: contentType || "application/octet-stream",
        upsert: false,
      });
      if (error) return json({ error: error.message }, 500);
      // Bucket stays private; serve the object through the read-only
      // `app-image` edge function so the URL never expires.
      const base = Deno.env.get("SUPABASE_URL")!;
      return json({ url: `${base}/functions/v1/app-image?path=${encodeURIComponent(path)}` });
    }

    const table = String(body.table || "");
    if (!ALLOWED_TABLES.has(table)) return json({ error: "Forbidden table" }, 403);

    if (action === "select") {
      const columns: string = typeof body.columns === "string" && body.columns.length > 0 ? body.columns : "*";
      let q: any = admin.from(table).select(columns);
      for (const [k, v] of Object.entries(body.match || {})) q = q.eq(k, v as any);
      for (const [k, v] of Object.entries(body.matchNeq || {})) q = q.neq(k, v as any);
      if (body.order && typeof body.order.column === "string") {
        q = q.order(body.order.column, { ascending: body.order.ascending !== false });
      }
      if (typeof body.limit === "number") q = q.limit(body.limit);
      const { data, error } = await q;
      if (error) return json({ error: error.message }, 500);
      return json({ data });
    }

    if (action === "upsert") {
      const onConflict: string | undefined = body.onConflict;
      const row = Array.isArray(body.row)
        ? body.row.map((r: any) => sanitize(table, { ...r }))
        : sanitize(table, { ...body.row });
      const q = admin.from(table).upsert(row, onConflict ? { onConflict } : undefined);
      const { data, error } = await q.select();
      if (error) return json({ error: error.message }, 500);
      return json({ data });
    }

    if (action === "insert") {
      const rows = Array.isArray(body.rows)
        ? body.rows.map((r: any) => sanitize(table, { ...r }))
        : sanitize(table, { ...body.rows });
      const { data, error } = await admin.from(table).insert(rows).select();
      if (error) return json({ error: error.message }, 500);
      return json({ data });
    }

    if (action === "update") {
      const patch = sanitize(table, { ...body.patch });
      let q: any = admin.from(table).update(patch);
      for (const [k, v] of Object.entries(body.match || {})) q = q.eq(k, v as any);
      for (const [k, v] of Object.entries(body.matchNeq || {})) q = q.neq(k, v as any);
      const { data, error } = await q.select();
      if (error) return json({ error: error.message }, 500);
      return json({ data });
    }

    if (action === "delete") {
      let q: any = admin.from(table).delete();
      for (const [k, v] of Object.entries(body.match || {})) q = q.eq(k, v as any);
      for (const [k, v] of Object.entries(body.matchNeq || {})) q = q.neq(k, v as any);
      const { error } = await q;
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
