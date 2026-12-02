import { useChatStore } from "../state/chatStore";
import { useMomentsStore } from "../state/momentsStore";
import { useWorldEventsStore, DAILY_SCOPE } from "../state/worldEventsStore";

/** Existing apps remain in the daily world; story scopes will be explicit in T24. */
export function startWorldEventBridge(): () => void {
  const chatOff = useChatStore.subscribe((state, previous) => {
    if(state.messages===previous.messages)return;
    for (const conversationId of new Set([...Object.keys(state.messages),...Object.keys(previous.messages)])) {
      const messages=state.messages[conversationId]??[],before=previous.messages[conversationId]??[];
      if(messages===before)continue;
      // Streaming deltas update only the last item and do not create confirmed facts.
      if(messages.length===before.length&&messages.at(-1)?.status==="streaming")continue;
      const appended=messages.length>before.length&&before.every((message,index)=>messages[index]===message);
      const old = appended?new Map():new Map(before.map(message => [message.id, message]));
      if(!appended){const ids=new Set(messages.map(message=>message.id));for(const message of before)if(!ids.has(message.id))useWorldEventsStore.getState().withdraw(DAILY_SCOPE,"chat.message",message.id);}
      for (const message of appended?messages.slice(before.length):messages) {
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
