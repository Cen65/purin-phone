import { expect, it } from "vitest";
import { validateWorldbookEntry } from "./worldbook-validation";
const entry = { title: "场景", content: "海边", mode: "regex" as const, keys: [], pattern: "[" };
it("识别非法正则和缺失触发词，常驻不需要触发词", () => {
  expect(validateWorldbookEntry(entry)).toContain("格式不正确");
  expect(validateWorldbookEntry({ ...entry, pattern: "海|风" })).toBe("");
  expect(validateWorldbookEntry({ ...entry, mode: "keyword" })).toContain("触发词");
  expect(validateWorldbookEntry({ ...entry, mode: "always" })).toBe("");
});
