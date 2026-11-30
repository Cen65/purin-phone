import { describe, expect, it } from "vitest";
import { parseCard } from "./charactersStore";

describe("full phone character exchange", () => {
  it("imports name, persona and personality without importing runtime data", () => {
    const draft = parseCard(JSON.stringify({ schema: "ai_phone_character", name: "小布", description: "温柔的朋友", personality: "安静", avatar: "none", apiKey: "never-copy" }));
    expect(draft).toEqual({ name: "小布", systemPrompt: "温柔的朋友", tagline: "安静", avatar: "🙂" });
  });
  it("accepts wrapped exports and rejects missing personas", () => {
    expect(parseCard(JSON.stringify({ schema: "ai_phone_character", data: { name: "小布", persona: "朋友" } })).systemPrompt).toBe("朋友");
    expect(() => parseCard(JSON.stringify({ schema: "ai_phone_character", name: "小布" }))).toThrow();
  });
});
