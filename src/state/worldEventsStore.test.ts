import { beforeEach, expect, it } from "vitest";
import { useWorldEventsStore, DAILY_SCOPE } from "./worldEventsStore";
beforeEach(() => useWorldEventsStore.setState({ events: [], consumed: {} }));
const draft = { ...DAILY_SCOPE, sourceId: "message-1", actorId: "alice", type: "chat.message" as const, text: "已经见面", occurredAt: 1 };
it("相同来源重放幂等，不同世界/分支独立且不读取未来", () => {
  const store = useWorldEventsStore.getState();
  expect(store.record(draft).id).toBe(store.record(draft).id);
  store.record({ ...draft, branchId: "alternate", text: "另一个选择" });
  store.record({ ...draft, worldId: "story", text: "主线秘密" });
  store.record({ ...draft, sourceId: "future", occurredAt: 100 });
  expect(store.read(DAILY_SCOPE, 50).map(event => event.text)).toEqual(["已经见面"]);
});
it("消费方独立、确认幂等、禁止跨分支消费", () => {
  const store = useWorldEventsStore.getState(); const event = store.record(draft);
  store.acknowledge(DAILY_SCOPE, "social", event.id); store.acknowledge(DAILY_SCOPE, "social", event.id);
  expect(store.pending(DAILY_SCOPE, "social")).toEqual([]);
  expect(store.pending(DAILY_SCOPE, "diary")).toHaveLength(1);
  expect(() => store.acknowledge({ ...DAILY_SCOPE, branchId: "other" }, "social", event.id)).toThrow();
});
it("拒绝无来源与无效时间的事实", () => {
  expect(() => useWorldEventsStore.getState().record({ ...draft, sourceId: "" })).toThrow();
  expect(() => useWorldEventsStore.getState().record({ ...draft, occurredAt: NaN })).toThrow();
});
