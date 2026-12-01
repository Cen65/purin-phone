import { beforeEach, expect, it, vi } from "vitest";
import { useSmsStore } from "../state/smsStore";
import { useWorldEventsStore, DAILY_SCOPE } from "../state/worldEventsStore";
import { useCharactersStore } from "../state/charactersStore";
import { useSettingsStore } from "../state/settingsStore";
import { registerProvider } from "./providers";
import { requestSms } from "./sms";
import { buildSystemPrompt } from "./prompt";
const character = { id: "a", name: "甲", avatar: "", tagline: "", systemPrompt: "", createdAt: 0 };
beforeEach(() => { useSmsStore.setState({ messages: [] }); useWorldEventsStore.setState({ events: [], consumed: {} }); useCharactersStore.setState({ characters: [character] }); useSettingsStore.setState({ api: { provider: "sms-qa", baseUrl: "https://qa.invalid", apiKey: "qa", model: "qa" } }); });
it("keeps channels isolated but exposes owned SMS to chat, read and deletion withdraw sources", () => {
  const message = useSmsStore.getState().add("a", "in", "今晚去海边");
  expect(useSmsStore.getState().messages[0].read).toBe(false);
  expect(buildSystemPrompt(character, useSettingsStore.getState().persona)).toContain("今晚去海边");
  expect(buildSystemPrompt({ ...character, id: "b" }, useSettingsStore.getState().persona)).not.toContain("今晚去海边");
  useSmsStore.getState().read("a"); expect(useSmsStore.getState().messages[0].read).toBe(true);
  useSmsStore.getState().remove(message.id); expect(useWorldEventsStore.getState().read(DAILY_SCOPE)).toHaveLength(0);
  expect(() => useSmsStore.getState().add("a", "out", " ")).toThrow();
});
it("failed generation preserves outgoing without duplicating it, retry succeeds", async () => {
  const chat = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ content: "收到" }); registerProvider({ id: "sms-qa", label: "qa", chat });
  useSmsStore.getState().add("a", "out", "想你");
  await expect(requestSms("a")).rejects.toThrow("offline"); expect(useSmsStore.getState().messages).toHaveLength(1);
  await requestSms("a"); expect(useSmsStore.getState().messages.map(message => message.direction)).toEqual(["out", "in"]);
});
it("cancel and deletion while pending do not resurrect incoming messages; concurrent calls blocked", async () => {
  let resolve!: (value: { content: string }) => void; registerProvider({ id: "sms-qa", label: "qa", chat: () => new Promise(done => { resolve = done; }) });
  const abort = new AbortController(); const run = requestSms("a", abort.signal);
  await expect(requestSms("a")).rejects.toThrow("正在编写"); abort.abort(); resolve({ content: "late" }); await run; expect(useSmsStore.getState().messages).toHaveLength(0);
  const deleted = requestSms("a"); useCharactersStore.setState({ characters: [] }); resolve({ content: "late" }); await expect(deleted).rejects.toThrow("角色已删除");
});
