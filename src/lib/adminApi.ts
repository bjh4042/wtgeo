import { supabase } from "@/integrations/supabase/client";

// 비밀번호는 이 변수에만 둔다. 브라우저 저장소에 쓰지 않으므로 새로 고치거나 탭을 닫으면 사라진다.
let adminPassword: string | null = null;

// 예전 버전이 sessionStorage 에 남긴 값을 지운다.
try { sessionStorage.removeItem("geoje-admin-pw"); } catch { /* 저장소를 쓸 수 없는 환경 */ }

export function setAdminPassword(pw: string) {
  adminPassword = pw;
}
export function clearAdminPassword() {
  adminPassword = null;
}

async function call(action: string, params: Record<string, unknown> = {}) {
  const password = adminPassword;
  if (!password) throw new Error("관리자 인증이 필요합니다.");
  const { data, error } = await supabase.functions.invoke("admin-action", {
    body: { password, action, ...params },
  });
  if (error) throw error;
  if (data && (data as any).error) throw new Error((data as any).error);
  return data;
}

export type VerifyResult = "ok" | "wrong" | "locked" | "failed";

export async function verifyAdminPassword(pw: string): Promise<VerifyResult> {
  try {
    const { data, error } = await supabase.functions.invoke("admin-action", {
      body: { password: pw, action: "verify" },
    });
    if (error) {
      const status = (error as { context?: { status?: number } }).context?.status;
      return status === 401 ? "wrong" : status === 429 ? "locked" : "failed";
    }
    return (data as { ok?: boolean } | null)?.ok ? "ok" : "failed";
  } catch {
    return "failed";
  }
}

type Match = Record<string, string | number | boolean>;

export const adminApi = {
  upsert(table: string, row: any | any[], onConflict?: string) {
    return call("upsert", { table, row, onConflict });
  },
  select(table: string, opts: { columns?: string; match?: Match; matchNeq?: Match; order?: { column: string; ascending?: boolean }; limit?: number } = {}) {
    return call("select", { table, ...opts });
  },
  insert(table: string, rows: any | any[]) {
    return call("insert", { table, rows });
  },
  update(table: string, patch: any, opts: { match?: Match; matchNeq?: Match }) {
    return call("update", { table, patch, ...opts });
  },
  delete(table: string, opts: { match?: Match; matchNeq?: Match }) {
    return call("delete", { table, ...opts });
  },
  async uploadImage(
    folder: string,
    file: File,
  ): Promise<string> {
    const buf = await file.arrayBuffer();
    // base64 encode without blowing the stack on large files
    const bytes = new Uint8Array(buf);
    let binary = "";
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
      binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
    }
    const base64 = btoa(binary);
    const ext = (file.name.split(".").pop() || "bin").toLowerCase();
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    const res = await call("upload", {
      folder,
      filename,
      contentType: file.type || undefined,
      base64,
    });
    return (res as any).url as string;
  },
};
