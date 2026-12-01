import { useChatStore } from "../state/chatStore";
import { useMomentsStore } from "../state/momentsStore";
import { useWorldEventsStore, DAILY_SCOPE } from "../state/worldEventsStore";

/** Existing apps remain in the daily world; story scopes will be explicit in T24. */
export function startWorldEventBridge(): () => void {
  const chatOff = useChatStore.subscribe((state, previous) => {
    const liveIds = new Set(Object.values(state.messages).flat().map(message => message.id));
    for (const message of Object.values(previous.messages).flat()) {
      if (!liveIds.has(message.id)) useWorldEventsStore.getState().withdraw(DAILY_SCOPE, "chat.message", message.id);
    }
    for (const [conversationId, messages] of Object.entries(state.messages)) {
      const old = new Map((previous.messages[conversationId] ?? []).map(message => [message.id, message]));
      for (const message of messages) {
        if (message.status !== "done" || !message.content.trim()) continue;
        if (old.get(message.id)?.status === "done") continue;
        useWorldEventsStore.getState().record({ ...DAILY_SCOPE, type: "chat.message", sourceId: message.id,
          actorId: message.role === "user" ? "me" : message.speakerId ?? conversationId,
          participantIds: [conversationId, ...(message.speakerId ? [message.speakerId] : [])],
          text: message.content, occurredAt: message.createdAt });
      }
    }
  });
  const socialOff = useMomentsStore.subscribe((state, previous) => {
    const liveIds = new Set(state.moments.map(moment => moment.id));
    for (const moment of previous.moments) {
      if (!liveIds.has(moment.id)) useWorldEventsStore.getState().withdraw(DAILY_SCOPE, "social.post", moment.id);
    }
    const ids = new Set(previous.moments.map(moment => moment.id));
    for (const moment of state.moments) {
      if (!ids.has(moment.id) && moment.text.trim()) useWorldEventsStore.getState().record({ ...DAILY_SCOPE,
        type: "social.post", sourceId: moment.id, actorId: moment.authorId, text: moment.text, occurredAt: moment.createdAt });
    }
  });
  return () => { chatOff(); socialOff(); };
}
