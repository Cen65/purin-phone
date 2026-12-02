import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
import { DAILY_SCOPE, useWorldEventsStore } from "./worldEventsStore";
import { bus } from "../core/events";
import { usePhoneStore } from "./phoneStore";

export interface Sms { id: string; characterId: string; direction: "in" | "out"; text: string; at: number; read: boolean }
interface State { messages: Sms[]; add: (characterId: string, direction: Sms["direction"], text: string) => Sms; read: (characterId: string) => void; remove: (id: string) => void; clear: (characterId: string) => void }
export const useSmsStore = create<State>()(persist((set, get) => ({
  messages: [],
  add: (characterId, direction, text) => {
    if (!characterId || !text.trim() || text.length > 2000) throw new Error("请选择角色，短信需要 1–2000 字");
    const message: Sms = { id: uid(), characterId, direction, text: text.trim(), at: Date.now(), read: direction === "out" };
    useWorldEventsStore.getState().record({ ...DAILY_SCOPE, type: "sms.message", sourceId: message.id, actorId: direction === "out" ? "me" : characterId, participantIds: [characterId], text: message.text, occurredAt: message.at });
    set(state => ({ messages: [...state.messages, message] }));
    if (direction === "in" && usePhoneStore.getState().activeAppId !== "sms") bus.emit("notify", { appId: "sms", title: "收到角色短信", body: message.text.slice(0, 80) });
    return message;
  },
  read: characterId => set(state => ({ messages: state.messages.map(message => message.characterId === characterId ? { ...message, read: true } : message) })),
  remove: id => { useWorldEventsStore.getState().withdraw(DAILY_SCOPE, "sms.message", id); set(state => ({ messages: state.messages.filter(message => message.id !== id) })); },
  clear: characterId => { for (const message of get().messages.filter(message => message.characterId === characterId)) get().remove(message.id); },
}), { name: "purin.sms", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
