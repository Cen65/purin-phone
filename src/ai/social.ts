import { useSocialStore, type SocialPlatform } from "../state/socialStore";
import { useCharactersStore } from "../state/charactersStore";
import { useSettingsStore, isApiReady } from "../state/settingsStore";
import { DAILY_SCOPE, useWorldEventsStore } from "../state/worldEventsStore";
import { buildSystemPrompt } from "./prompt";
import { getProvider } from "./providers";
import { useWorldbookStore } from "../state/worldbookStore";
import { collectWorldbookContext } from "../core/worldbook";
const running = new Set<string>();
export async function generateSocial(platform: SocialPlatform, characterId: string, parentId?: string, signal?: AbortSignal): Promise<void> {
  const key = `${platform}:${characterId}`;
  if (running.has(key)) throw new Error("该角色正在创作，请等待");
  const character = useCharactersStore.getState().characters.find(item => item.id === characterId);
  const { api, persona } = useSettingsStore.getState(); const provider = getProvider(api.provider);
  if (!character) throw new Error("请选择有效角色");
  if (!isApiReady(api) || !provider) throw new Error("请先在设置填写模型服务");
  const parent = useSocialStore.getState().posts.find(post => post.id === parentId && post.platform === platform);
  if (parentId && !parent) throw new Error("原帖已经删除");
  running.add(key);
  try {
    const events = useWorldEventsStore.getState().read(DAILY_SCOPE).filter(event => event.type === "social.post").slice(-15).map(event => event.text.slice(0, 400)).join("\n");
    const worldbook = collectWorldbookContext(useWorldbookStore.getState().books.filter(book => character.worldbookIds?.includes(book.id)), parent?.text ?? "");
    const result = await provider.chat({ ...api, signal, messages: [
      { role: "system", content: buildSystemPrompt(character, persona, worldbook.system, false) + `\n当前渠道：${platform}。只生成一条${parent ? "回复" : "公开帖子"}正文，最多 280 字。不能泄露私信、短信、私密聊天或个人健康资料，不要编造未发生剧情。参考已发生公开事件：\n${events}\n${worldbook.context}` },
      { role: "user", content: parent ? `回复 ${parent.authorName} 的帖子：${parent.text}` : "写一条此刻的日常动态。" },
    ] });
    if (signal?.aborted) return;
    if (!useCharactersStore.getState().characters.some(item => item.id === characterId)) throw new Error("角色已删除，未发布");
    if (!result.content.trim()) throw new Error("返回了空内容，请重试");
    useSocialStore.getState().publish(platform, characterId, character.name, result.content.slice(0, 1000), parentId);
  } finally { running.delete(key); }
}
