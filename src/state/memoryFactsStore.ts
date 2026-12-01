import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
import { useWorldEventsStore, type WorldScope } from "./worldEventsStore";

export interface MemoryFact extends WorldScope {
  id: string; characterId: string; text: string; sourceIds: string[]; updatedAt: number;
}
interface MemoryState {
  facts: MemoryFact[];
  save: (scope: WorldScope, characterId: string, text: string, sourceIds: string[]) => MemoryFact;
  remove: (id: string) => void;
  read: (scope: WorldScope, characterId: string) => MemoryFact[];
}
export const useMemoryFactsStore = create<MemoryState>()(persist((set, get) => ({
  facts: [],
  save: (scope, characterId, text, sourceIds) => {
    if (!characterId || !text.trim()) throw new Error("请选择角色并填写记忆");
    const allowed = useWorldEventsStore.getState().read(scope);
    if (sourceIds.some(id => !allowed.some(event => event.id === id && (event.type === "social.post" || event.actorId === characterId || event.participantIds?.includes(characterId))))) {
      throw new Error("记忆来源不属于该角色的当前世界，或已经失效");
    }
    const previous = get().facts.find(fact => fact.worldId === scope.worldId && fact.branchId === scope.branchId && fact.characterId === characterId);
    const fact: MemoryFact = { ...scope, id: previous?.id ?? uid(), characterId, text: text.trim().slice(0, 2000), sourceIds: [...new Set(sourceIds)], updatedAt: Date.now() };
    set(state => ({ facts: [...state.facts.filter(item => item.id !== fact.id), fact] }));
    return fact;
  },
  remove: id => set(state => ({ facts: state.facts.filter(fact => fact.id !== id) })),
  read: (scope, characterId) => {
    const validIds = new Set(useWorldEventsStore.getState().read(scope).map(event => event.id));
    return get().facts.filter(fact => fact.worldId === scope.worldId && fact.branchId === scope.branchId && fact.characterId === characterId && fact.sourceIds.every(id => validIds.has(id)));
  },
}), { name: "purin.memory-facts", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
