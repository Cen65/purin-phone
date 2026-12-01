import { beforeEach, expect, it } from "vitest";
import { useMemoryFactsStore } from "./memoryFactsStore";
import { useWorldEventsStore, DAILY_SCOPE } from "./worldEventsStore";
import { memoryTextFor, saveCharacterMemory, forgetCharacterMemory } from "../core/character-memory";
import { useCharactersStore } from "./charactersStore";
import { useChatStore } from "./chatStore";
beforeEach(() => {
  useMemoryFactsStore.setState({ facts: [] }); useWorldEventsStore.setState({ events: [], consumed: {} });
  useCharactersStore.setState({ characters: [{ id: "a", name: "A", avatar: "🙂", tagline: "", systemPrompt: "", createdAt: 0 }] });
  useChatStore.setState({ messages: {}, generating: {} });
});
it("摘要保留聊天来源，修正复用记录，删除来源不再注入旧摘要", () => {
  useChatStore.getState().addUserMessage("a", "喜欢海边");
  saveCharacterMemory("a", "喜欢海边");
  const fact = useMemoryFactsStore.getState().facts[0]; expect(fact.sourceIds).toHaveLength(1);
  saveCharacterMemory("a", "更喜欢山林"); expect(useMemoryFactsStore.getState().facts).toHaveLength(1);
  const character = useCharactersStore.getState().characters[0]; expect(memoryTextFor(character)).toBe("更喜欢山林");
  const source = useWorldEventsStore.getState().events[0]; useWorldEventsStore.getState().withdraw(DAILY_SCOPE, source.type, source.sourceId);
  expect(memoryTextFor(character)).toBe("");
});
it("拒绝其他角色的私聊与其他分支来源，允许当前世界公共动态", () => {
  const events = useWorldEventsStore.getState(); const store = useMemoryFactsStore.getState();
  const source = events.record({ ...DAILY_SCOPE, type: "chat.message", actorId: "b", sourceId: "private", text: "B的秘密", occurredAt: 1 });
  expect(() => store.save(DAILY_SCOPE, "a", "不该知道", [source.id])).toThrow();
  expect(() => store.save({ ...DAILY_SCOPE, branchId: "other" }, "b", "跨线", [source.id])).toThrow();
  const post = events.record({ ...DAILY_SCOPE, type: "social.post", actorId: "b", sourceId: "public", text: "公开动态", occurredAt: 1 });
  expect(store.save(DAILY_SCOPE, "a", "记下公开动态", [post.id]).sourceIds).toEqual([post.id]);
});
it("删除摘要清除兼容字段，不覆盖旧会话", () => {
  useChatStore.getState().addUserMessage("a", "原文");saveCharacterMemory("a", "摘要");forgetCharacterMemory("a");
  expect(useMemoryFactsStore.getState().facts).toEqual([]);expect(memoryTextFor(useCharactersStore.getState().characters[0])).toBe("");
  expect(useChatStore.getState().messages.a[0].content).toBe("原文");
});
