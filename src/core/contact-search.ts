import type { Character } from "../types";

export function matchesContact(character: Pick<Character, "name" | "tagline">, query: string): boolean {
  const text = query.trim().toLocaleLowerCase();
  return !text || `${character.name}\n${character.tagline}`.toLocaleLowerCase().includes(text);
}
