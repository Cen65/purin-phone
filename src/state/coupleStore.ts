import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
export interface CoupleEntry { id: string; kind: "message" | "wish" | "photo"; text: string; imageId?: string; done: boolean }
export interface CoupleSpace { characterId: string; date: string; entries: CoupleEntry[] }
interface State { spaces: CoupleSpace[]; bind: (id: string, date: string) => void; unbind: (id: string) => void; add: (id: string, kind: CoupleEntry["kind"], text: string, imageId?: string) => void; remove: (id: string, entryId: string) => void; toggle: (id: string, entryId: string) => void }
export const useCoupleStore = create<State>()(persist(set => ({
  spaces: [],
  bind: (id, date) => { if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date + "T00:00:00Z").toISOString().slice(0, 10) !== date) throw new Error("请选择角色和有效纪念日"); set(state => ({ spaces: state.spaces.some(space => space.characterId === id) ? state.spaces.map(space => space.characterId === id ? { ...space, date } : space) : [...state.spaces, { characterId: id, date, entries: [] }] })); },
  unbind: id => set(state => ({ spaces: state.spaces.filter(space => space.characterId !== id) })),
  add: (id, kind, text, imageId) => { if (!text.trim() || text.length > 1000 || (kind === "photo" && !imageId)) throw new Error("请填写 1–1000 字，相册需要图片"); set(state => ({ spaces: state.spaces.map(space => space.characterId === id ? { ...space, entries: [...space.entries, { id: uid(), kind, text: text.trim(), imageId, done: false }] } : space) })); },
  remove: (id, entryId) => set(state => ({ spaces: state.spaces.map(space => space.characterId === id ? { ...space, entries: space.entries.filter(entry => entry.id !== entryId) } : space) })),
  toggle: (id, entryId) => set(state => ({ spaces: state.spaces.map(space => space.characterId === id ? { ...space, entries: space.entries.map(entry => entry.id === entryId && entry.kind === "wish" ? { ...entry, done: !entry.done } : entry) } : space) })),
}), { name: "purin.couples", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
