import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

import { adminApi, clearAdminPassword, setAdminPassword, verifyAdminPassword } from "@/lib/adminApi";
import { safeUrl } from "@/lib/adminValidation";
import { containsPersonalInfo, validateStudentText } from "@/lib/contentFilter";
import { escapeHtml } from "@/lib/safeHtml";
import { clearDeviceData } from "@/lib/studentStore";
import { newerVersion } from "@/data/changelog";
import { schools } from "@/data/schools";
import { places } from "@/data/places";
import { buildCsp } from "../../csp";

// 모두 지어낸 값이다. 실제 비밀번호나 연락처를 쓰지 않는다.
const FAKE_PASSWORD = "synthetic-password";

/** 테스트 환경의 Node 버전에 따라 저장소가 없을 수 있어 같은 모양으로 만든다. */
function fakeStorage(): Storage {
  const define = (o: object, fns: Record<string, unknown>) =>
    Object.entries(fns).forEach(([k, value]) => Object.defineProperty(o, k, { value, enumerable: false }));
  const store: Record<string, string> = {};
  define(store, {
    getItem: (k: string) => (Object.keys(store).includes(k) ? store[k] : null),
    setItem: (k: string, v: string) => { store[k] = String(v); },
    removeItem: (k: string) => { delete store[k]; },
  });
  return store as unknown as Storage;
}

beforeEach(() => {
  invoke.mockReset();
  vi.stubGlobal("localStorage", fakeStorage());
  vi.stubGlobal("sessionStorage", fakeStorage());
  clearAdminPassword();
});
afterEach(() => { vi.unstubAllGlobals(); });

describe("관리자 비밀번호", () => {
  it("브라우저 저장소에 남기지 않는다", async () => {
    invoke.mockResolvedValue({ data: { data: [] }, error: null });
    setAdminPassword(FAKE_PASSWORD);
    await adminApi.select("error_reports");
    expect(invoke.mock.calls[0][1].body.password).toBe(FAKE_PASSWORD);
    expect(JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage })).not.toContain(FAKE_PASSWORD);
  });
  it("로그아웃하면 관리자 요청을 보내지 않는다", async () => {
    setAdminPassword(FAKE_PASSWORD);
    clearAdminPassword();
    await expect(adminApi.select("error_reports")).rejects.toThrow();
    expect(invoke).not.toHaveBeenCalled();
  });
  it("틀림·잠김·연결 실패를 구분한다", async () => {
    const fail = (status?: number) => invoke.mockResolvedValueOnce({ data: null, error: { context: { status } } });
    fail(401); expect(await verifyAdminPassword("x")).toBe("wrong");
    fail(429); expect(await verifyAdminPassword("x")).toBe("locked");
    fail(); expect(await verifyAdminPassword("x")).toBe("failed");
    invoke.mockResolvedValueOnce({ data: { ok: true }, error: null });
    expect(await verifyAdminPassword("x")).toBe("ok");
  });
});

describe("연락처 막기", () => {
  it("휴대전화·이메일·주민등록번호 모양을 찾는다", () => {
    for (const t of ["제 번호는 010-0000-0000", "01000000000", "010 0000 0000", "test@example.com 으로 주세요", "000000-3000000"]) {
      expect(containsPersonalInfo(t), t).toBe(true);
    }
    expect(validateStudentText("010-0000-0000", { label: "설명" }).ok).toBe(false);
  });
  it("장소 전화번호와 앱의 장소 자료는 막지 않는다", () => {
    for (const t of ["055-639-0000", "055-1234-5678", "1592년 5월 7일", "인구 232000명", "거제중앙로 13길 14"]) expect(containsPersonalInfo(t), t).toBe(false);
    const own = [...places.map((p) => `${p.name} ${p.address} ${p.description}`), ...schools.map((s) => `${s.name} ${s.address} ${s.phone ?? ""}`)];
    expect(own.filter(containsPersonalInfo)).toEqual([]);
  });
});

describe("HTML 삽입과 링크", () => {
  it("이름에 든 태그를 글자로 바꾼다", () => {
    const box = document.createElement("div");
    box.innerHTML = `<b title="${escapeHtml('" onmouseover="alert(1)')}">${escapeHtml("<img src=x onerror=alert(1)><script>alert(1)</script>")}</b>`;
    expect(box.querySelector("img, script")).toBeNull();
    expect(box.querySelector("b")!.getAttributeNames()).toEqual(["title"]);
  });
  it("실행되는 주소는 링크로 쓰지 않는다", () => {
    for (const u of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "vbscript:x"]) expect(safeUrl(u)).toBeUndefined();
    expect(safeUrl("https://example.com")).toBe("https://example.com");
  });
});

it("앱 자료에 http 주소가 없다", () => {
  for (const f of ["places", "schools", "schoolQA", "content", "gyeongnam"]) expect(readFileSync(`src/data/${f}.ts`, "utf8"), f).not.toContain("http://");
});

it("CSP 는 인라인 스크립트와 eval 을 허용하지 않는다", () => {
  const CSP = buildCsp();
  const script = CSP.split("; ").find((d) => d.startsWith("script-src"))!;
  expect(script).not.toMatch(/unsafe|\*(\s|$)|https:(\s|$)/);
  expect(CSP).toContain("object-src 'none'");
});

it("CSP 가 배포본과 저장소의 DB 주소를 모두 허용한다", () => {
  const connect = (url?: string) => buildCsp(url).split("; ").find((d) => d.startsWith("connect-src"))!.split(" ");
  // 배포본은 *.lovable.cloud 로 접속한다. 빠지면 DB 자료가 하나도 나오지 않는다.
  for (const h of ["*.supabase.co", "*.lovable.cloud"]) expect(connect()).toEqual(expect.arrayContaining([`https://${h}`, `wss://${h}`]));
  expect(connect("https://db.example.com")).toContain("https://db.example.com");
});

it("이 기기에 남은 앱 기록만 모두 지운다", () => {
  localStorage.setItem("wtgeo-worksheets", "{}");
  localStorage.setItem("geoje-favorites", "[]");
  localStorage.setItem("other-app", "1");
  clearDeviceData();
  expect(Object.keys(localStorage)).toEqual(["other-app"]);
});

it("더 높은 버전을 고른다", () => {
  expect(newerVersion("2.0", "2.1")).toBe("2.1");
  expect(newerVersion("2.10", "2.9")).toBe("2.10");
  expect(newerVersion("", "2.1")).toBe("2.1");
});
