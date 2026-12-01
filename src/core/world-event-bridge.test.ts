import { expect, it } from "vitest";
import { startWorldEventBridge } from "./world-event-bridge";
import { useChatStore } from "../state/chatStore";
import { useMomentsStore } from "../state/momentsStore";
import { useWorldEventsStore, DAILY_SCOPE } from "../state/worldEventsStore";

it("聊天和社交产生共享事实，流式增量与重放不重复记录", () => {
  useChatStore.setState({ messages: {}, generating: {} });
  useMomentsStore.setState({ moments: [] });
  useWorldEventsStore.setState({ events: [], consumed: {} });
  const stop = startWorldEventBridge();
  try {
    const chat = useChatStore.getState();
    chat.addUserMessage("alice", "去海边");
    const id = chat.startAssistant("alice"); chat.appendDelta("alice", id, "好");
    expect(useWorldEventsStore.getState().read(DAILY_SCOPE)).toHaveLength(1);
    chat.finishAssistant("alice", id); chat.finishAssistant("alice", id);
    useMomentsStore.getState().addMoment({ authorId: "alice", authorName: "Alice", authorAvatar: "🙂", text: "到海边了" });
    expect(useWorldEventsStore.getState().read(DAILY_SCOPE).map(event => event.type)).toEqual(["chat.message", "chat.message", "social.post"]);
    chat.clearConversation("alice");
    expect(useWorldEventsStore.getState().read(DAILY_SCOPE).map(event => event.type)).toEqual(["social.post"]);
    useMomentsStore.getState().removeMoment(useMomentsStore.getState().moments[0].id);
    expect(useWorldEventsStore.getState().read(DAILY_SCOPE)).toEqual([]);
  } finally { stop(); }
});
