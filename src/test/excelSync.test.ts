import { describe, it, expect, vi } from "vitest";

// 내보내기는 파일을 저장하므로, 저장 대신 만들어진 통합 문서를 받아 둔다.
vi.mock("xlsx", async (importOriginal) => {
  const mod = await importOriginal<typeof import("xlsx")>();
  return { ...mod, writeFile: (wb: unknown) => { (globalThis as { __wb?: unknown }).__wb = wb; } };
});

import * as XLSX from "xlsx";
import {
  parseExcelToPlaces, deduplicatePlaces, exportPlacesToExcel,
  parseExcelToContent, deduplicateContent, exportContentToExcel,
} from "@/data/excelSync";
import { getMergedPlaces, getMergedContent } from "@/data/dataManager";

const exported = () => (globalThis as unknown as { __wb: XLSX.WorkBook }).__wb;
const toBuffer = (wb: XLSX.WorkBook) => XLSX.write(wb, { type: "array", bookType: "xlsx" });

describe("엑셀 내보내기 → 올리기", () => {
  it("장소: 내보낸 파일을 그대로 올리면 바뀌는 것이 없다", () => {
    const all = getMergedPlaces();
    exportPlacesToExcel(all);
    const { items, skipped } = parseExcelToPlaces(toBuffer(exported()));
    const res = deduplicatePlaces(items, all);
    expect(skipped).toBe(0);
    expect(items.length).toBe(all.length);
    expect(res.added).toBe(0);
    expect(res.updated).toBe(0);
    expect(res.unchanged).toBe(all.length);
  });

  it("장소: 한 칸을 고치면 그 값만 수정되고, 새 행은 추가된다", () => {
    const all = getMergedPlaces();
    exportPlacesToExcel(all);
    const wb = exported();
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]]);
    rows[0]["설명"] = "바뀐 설명입니다";
    rows.push({ ...rows[1], 장소명: "새로 만든 테스트 장소" });

    const wb2 = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb2, XLSX.utils.json_to_sheet(rows), "장소");
    const { items } = parseExcelToPlaces(toBuffer(wb2));
    const res = deduplicatePlaces(items, all);

    expect(res.updated).toBe(1);
    expect(res.added).toBe(1);
    const edited = res.toSave.find((t) => t.changes);
    expect(edited?.item.id).toBe(all[0].id);
    expect(Object.keys(edited?.changes ?? {})).toEqual(["description"]);
  });

  it("장소: 이름이 없거나 좌표가 잘못된 행은 제외하고 개수를 알려준다", () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
      { 장소명: "정상 장소", 카테고리: "관광", 설명: "설명", 도로명주소: "거제시", 위도: 34.88, 경도: 128.62, 학년: "3학년" },
      { 장소명: "", 카테고리: "관광", 설명: "이름 없음", 도로명주소: "거제시", 위도: 34.88, 경도: 128.62 },
      { 장소명: "좌표 오류", 카테고리: "관광", 설명: "설명", 도로명주소: "거제시", 위도: "없음", 경도: 128.62 },
    ]), "장소");
    const { items, skipped } = parseExcelToPlaces(toBuffer(wb));
    expect(items.map((p) => p.name)).toEqual(["정상 장소"]);
    expect(skipped).toBe(2);
  });

  it("이름이 같은 자료가 다른 시·군에 있어도 고친 쪽만 바뀐다", () => {
    const same = getMergedContent().filter((c) => c.name === "방어산");
    expect(same.map((c) => c.cityId).sort()).toEqual(["haman", "jinju"]);
    for (const c of same) {
      const res = deduplicateContent([{ ...c, id: "excel", description: "고친 설명" }], getMergedContent());
      expect(res.toSave.map((s) => [s.item.id, s.changes])).toEqual([[c.id, { description: "고친 설명" }]]);
    }
  });

  it("콘텐츠: 내보낸 파일을 그대로 올리면 바뀌는 것이 없다", () => {
    const all = getMergedContent();
    exportContentToExcel(all);
    const { items, skipped } = parseExcelToContent(toBuffer(exported()));
    const res = deduplicateContent(items, all);
    expect(skipped).toBe(0);
    expect(items.length).toBe(all.length);
    expect(res.added).toBe(0);
    expect(res.updated).toBe(0);
  });
});
