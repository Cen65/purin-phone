import { useSmsStore } from "../state/smsStore";
import { useCharactersStore } from "../state/charactersStore";
import { useSettingsStore, isApiReady } from "../state/settingsStore";
import { useWorldEventsStore, DAILY_SCOPE } from "../state/worldEventsStore";
import { buildSystemPrompt } from "./prompt";
import { getProvider } from "./providers";
import { useWorldbookStore } from "../state/worldbookStore";
import { collectWorldbookContext } from "../core/worldbook";

const active = new Set<string>();
export async function requestSms(characterId: string, signal?: AbortSignal): Promise<void> {
  if (active.has(characterId)) throw new Error("该角色正在编写短信");
  const character = useCharactersStore.getState().characters.find(item => item.id === characterId);
  const { api, persona } = useSettingsStore.getState();
  if (!character) throw new Error("角色已删除，请选择其他联系人");
  if (!isApiReady(api)) throw new Error("请先在设置填写模型服务");
  const provider = getProvider(api.provider);
  if (!provider) throw new Error("模型服务不可用");
  active.add(characterId);
  try {
    const history = useSmsStore.getState().messages.filter(message => message.characterId === characterId).slice(-20);
    const books = useWorldbookStore.getState().books.filter(book => character.worldbookIds?.includes(book.id));
    const worldbook = collectWorldbookContext(books, history.map(message => message.text).join("\n"));
    const context = useWorldEventsStore.getState().read(DAILY_SCOPE).filter(event => event.type === "social.post" || event.participantIds?.includes(characterId)).slice(-12).map(event => `[${event.type}] ${event.text.slice(0, 600)}`).join("\n");
    const result = await provider.chat({ ...api, signal, messages: [
      { role: "system", content: buildSystemPrompt(character, persona, worldbook.system) + "\n当前渠道：短信。只写一条短信正文，简短自然。以下为已发生的共同事件，不能编造未来事实：\n" + context + "\n" + worldbook.context },
      ...history.map(message => ({ role: message.direction === "out" ? "user" as const : "assistant" as const, content: message.text })),
      { role: "user", content: history.at(-1)?.direction === "out" ? "请回复上一条短信。" : "请主动给我发一条短信。" },
    ] });
    if (signal?.aborted) return;
    if (!useCharactersStore.getState().characters.some(item => item.id === characterId)) throw new Error("角色已删除，未保存短信");
    if (!result.content.trim()) throw new Error("收到空短信，请重试");
    useSmsStore.getState().add(characterId, "in", result.content.trim().slice(0, 2000));
  } finally { active.delete(characterId); }
}

