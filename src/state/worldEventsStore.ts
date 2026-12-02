import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";

export interface WorldScope { worldId: string; branchId: string }
export const DAILY_SCOPE: WorldScope = { worldId: "daily", branchId: "main" };
export type WorldEventType = "chat.message" | "sms.message" | "social.post" | "diary.entry" | "purchase.order" | "story.step";
export interface WorldEvent extends WorldScope {
  id: string;
  sourceId: string;
  type: WorldEventType;
  actorId: string;
  participantIds?: string[];
  text: string;
  occurredAt: number;
  recordedAt: number;
}
export type EventDraft = Omit<WorldEvent, "id" | "recordedAt">;
const sameScope = (a: WorldScope, b: WorldScope) => a.worldId === b.worldId && a.branchId === b.branchId;
interface EventsState {
  events: WorldEvent[];
  consumed: Record<string, string[]>;
  record: (draft: EventDraft) => WorldEvent;
  read: (scope: WorldScope, through?: number) => WorldEvent[];
  pending: (scope: WorldScope, consumerId: string, through?: number) => WorldEvent[];
  acknowledge: (scope: WorldScope, consumerId: string, eventId: string) => void;
  withdraw: (scope: WorldScope, type: WorldEventType, sourceId: string) => void;
}
const consumerKey = (scope: WorldScope, consumerId: string) => JSON.stringify([scope.worldId, scope.branchId, consumerId]);

/** Durable cross-app facts; each source event is recorded once per world/branch. */
export const useWorldEventsStore = create<EventsState>()(persist((set, get) => ({
  events: [], consumed: {},
  withdraw: (scope, type, sourceId) => {
    const removed = new Set(get().events.filter(event => sameScope(event, scope) && event.type === type && event.sourceId === sourceId).map(event => event.id));
    if (!removed.size) return;
    set(state => ({ events: state.events.filter(event => !removed.has(event.id)),
      consumed: Object.fromEntries(Object.entries(state.consumed).map(([key, ids]) => [key, ids.filter(id => !removed.has(id))])) }));
  },
  record: (draft) => {
    if (![draft.worldId, draft.branchId, draft.sourceId, draft.actorId, draft.text].every(value => typeof value === "string" && value.trim()) || !Number.isFinite(draft.occurredAt)) {
      throw new Error("事件缺少世界、分支、来源、角色、内容或有效时间");
    }
    const previous = get().events.find(event => sameScope(event, draft) && event.type === draft.type && event.sourceId === draft.sourceId);
    if (previous) return previous;
    const event: WorldEvent = { ...draft, id: uid(), recordedAt: Date.now() };
    set(state => ({ events: [...state.events, event] }));
    return event;
  },
  read: (scope, through = Date.now()) => get().events.filter(event => sameScope(event, scope) && event.occurredAt <= through)
    .sort((a, b) => a.occurredAt - b.occurredAt || a.recordedAt - b.recordedAt),
  pending: (scope, consumerId, through) => {
    const ids = get().consumed[consumerKey(scope, consumerId)] ?? [];
    return get().read(scope, through).filter(event => !ids.includes(event.id));
  },
  acknowledge: (scope, consumerId, eventId) => {
    if (!consumerId.trim()) throw new Error("消费方不能为空");
    if (!get().events.some(event => event.id === eventId && sameScope(event, scope))) throw new Error("不能消费其他世界或分支的事件");
    const key = consumerKey(scope, consumerId);
    set(state => ({ consumed: { ...state.consumed, [key]: [...new Set([...(state.consumed[key] ?? []), eventId])] } }));
  },
}), { name: "purin.world-events", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
