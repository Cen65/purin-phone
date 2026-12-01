import { beforeEach, expect, it, vi } from "vitest";
import { useSocialStore } from "../state/socialStore";
import { useWorldEventsStore, DAILY_SCOPE } from "../state/worldEventsStore";
import { useCharactersStore } from "../state/charactersStore";
import { useSettingsStore } from "../state/settingsStore";
import { registerProvider } from "./providers";
import { generateSocial } from "./social";
beforeEach(() => { useSocialStore.setState({ posts: [], following: {} }); useWorldEventsStore.setState({ events: [], consumed: {} }); useCharactersStore.setState({ characters: [{ id: "a", name: "甲", tagline: "", avatar: "", systemPrompt: "", memory: "私密记忆", createdAt: 0 }] }); useSettingsStore.setState({ api: { provider: "social-qa", baseUrl: "https://qa.invalid", apiKey: "qa", model: "qa" } }); });
it("toggle reactions and follow without duplicates; delete descendants and source facts", () => {
  const store = useSocialStore.getState(); const parent = store.publish("twitter", "me", "我", "你好 #日常"); const reply = store.publish("twitter", "a", "甲", "回复", parent.id); store.publish("twitter", "me", "我", "回复的回复", reply.id);
  store.react(parent.id, "a", "likes"); store.react(parent.id, "a", "likes"); expect(useSocialStore.getState().posts.at(-1)?.likes).toHaveLength(0);
  store.follow("twitter", "a"); store.follow("twitter", "a"); expect(useSocialStore.getState().following.twitter).toEqual([]);
  store.remove(parent.id); expect(useSocialStore.getState().posts).toHaveLength(0); expect(useWorldEventsStore.getState().read(DAILY_SCOPE)).toHaveLength(0); expect(() => store.publish("twitter", "a", "甲", "过期回复", parent.id)).toThrow();
});
it("public request excludes private messages, future events and other branches; retries preserve exactly one post", async () => {
  const events = useWorldEventsStore.getState();
  events.record({ ...DAILY_SCOPE, sourceId: "sms", type: "sms.message", actorId: "a", participantIds: ["a"], text: "私密短信", occurredAt: Date.now() });
  events.record({ ...DAILY_SCOPE, sourceId: "future", type: "social.post", actorId: "a", text: "未来事件", occurredAt: Date.now() + 999999 });
  events.record({ worldId: "other", branchId: "main", sourceId: "other", type: "social.post", actorId: "a", text: "其他世界", occurredAt: 1 });
  const chat = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ content: "公开动态" }); registerProvider({ id: "social-qa", label: "qa", chat });
  await expect(generateSocial("twitter", "a")).rejects.toThrow(); expect(useSocialStore.getState().posts).toHaveLength(0); await generateSocial("twitter", "a"); expect(useSocialStore.getState().posts).toHaveLength(1);
  const prompt = JSON.stringify(chat.mock.calls[1]); for (const text of ["私密记忆", "私密短信", "未来事件", "其他世界"]) expect(prompt).not.toContain(text);
});
it("cancel and removed parent prevent late reply from publishing", async () => {
  let resolve!: (value: { content: string }) => void; registerProvider({ id: "social-qa", label: "qa", chat: () => new Promise(done => { resolve = done; }) });
  const parent = useSocialStore.getState().publish("twitter", "me", "我", "原帖"); const pending = generateSocial("twitter", "a", parent.id); await expect(generateSocial("twitter", "a")).rejects.toThrow("正在创作"); useSocialStore.getState().remove(parent.id); resolve({ content: "迟到" }); await expect(pending).rejects.toThrow("原帖已经删除"); expect(useSocialStore.getState().posts).toHaveLength(0);
  const abort = new AbortController(); const cancelled = generateSocial("twitter", "a", undefined, abort.signal); abort.abort(); resolve({ content: "取消" }); await cancelled; expect(useSocialStore.getState().posts).toHaveLength(0);
});
