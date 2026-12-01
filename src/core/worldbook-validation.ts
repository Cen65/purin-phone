import type { WorldbookEntry } from "./worldbook";
export function validateWorldbookEntry(entry: Pick<WorldbookEntry, "title" | "content" | "mode" | "pattern" | "keys">): string {
  if (!entry.title.trim() || !entry.content.trim()) return "请填写条目名和内容。";
  if (entry.mode === "keyword" && !entry.keys.some(key => key.trim())) return "请至少填写一个触发词。";
  if (entry.mode === "regex") {
    if (!entry.pattern.trim()) return "请填写正则表达式。";
    try { new RegExp(entry.pattern, "i"); } catch { return "正则表达式格式不正确，请修改后保存。"; }
  }
  return "";
}
