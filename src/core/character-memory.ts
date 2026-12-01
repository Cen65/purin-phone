import { useCharactersStore } from "../state/charactersStore";
import { useChatStore } from "../state/chatStore";
import { useMemoryFactsStore } from "../state/memoryFactsStore";
import { useWorldEventsStore, DAILY_SCOPE } from "../state/worldEventsStore";
import type { Character } from "../types";

export function memoryTextFor(character: Character): string {
  if (!character.memoryFactId) return character.memory?.trim() ?? "";
  return useMemoryFactsStore.getState().read(DAILY_SCOPE, character.id).find(fact => fact.id === character.memoryFactId)?.text ?? "";
}

export function saveCharacterMemory(characterId: string, text: string, cursor?: string): void {
  if (!useCharactersStore.getState().characters.some(character => character.id === characterId)) throw new Error("角色不存在");
  const existing = useMemoryFactsStore.getState().read(DAILY_SCOPE, characterId)[0];
  const ids = new Set(existing?.sourceIds ?? []);
  const history = useChatStore.getState().messages[characterId] ?? [];
  for (const message of history.slice(-40)) {
    if (message.status !== "done" || !message.content.trim()) continue;
    ids.add(useWorldEventsStore.getState().record({ ...DAILY_SCOPE, type: "chat.message", sourceId: message.id,
      actorId: message.role === "user" ? "me" : characterId, participantIds: [characterId], text: message.content, occurredAt: message.createdAt }).id);
  }
  if (!text.trim()) { forgetCharacterMemory(characterId); return; }
  const fact = useMemoryFactsStore.getState().save(DAILY_SCOPE, characterId, text, [...ids]);
  useCharactersStore.getState().updateCharacter(characterId, { memory: fact.text, memoryFactId: fact.id, memoryCursor: cursor ?? history.at(-1)?.id });
}

export function forgetCharacterMemory(characterId: string): void {
  for (const fact of useMemoryFactsStore.getState().facts.filter(fact => fact.characterId === characterId && fact.worldId === DAILY_SCOPE.worldId && fact.branchId === DAILY_SCOPE.branchId)) useMemoryFactsStore.getState().remove(fact.id);
  useCharactersStore.getState().updateCharacter(characterId, { memory: undefined, memoryFactId: undefined,
    memoryCursor: useChatStore.getState().messages[characterId]?.at(-1)?.id });
}
