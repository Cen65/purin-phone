import { createBackup } from "./backup";
import { isBackupKey, isPortableKey, portableValue } from "./backup-data";
import { listStoredImages, replaceStoredImages, type StoredImage } from "./imageStore";
import { downloadTextFile } from "./download";
import { beginMaintenance } from "./operations";
import { listStoredAudios, replaceStoredAudios, type StoredAudio } from "./audioStore";

export interface FullBackup { type: "purin.backup"; version: 2; createdAt: number; data: Record<string, string>; images: StoredImage[]; audio?: StoredAudio[] }
function validateState(key: string, value: unknown): void {
  if (!key.startsWith("purin.") || key === "purin.seed.v2") return;
  const fields: Record<string, string> = { "purin.characters": "characters", "purin.groups": "groups", "purin.worldbooks": "books", "purin.moments": "moments", "purin.notes": "notes", "purin.memory-facts": "facts", "purin.world-events": "events", "purin.apps": "installed" };
  fields["purin.sms"] = "messages";
  fields["purin.social"] = "posts";
  Object.assign(fields,{"purin.couples":"spaces","purin.wallet":"entries","purin.payments":"payments","purin.accounting":"manual","purin.shop":"orders","purin.food":"orders","purin.health":"entries","purin.stories":"runs","purin.music":"tracks","purin.diary":"entries","purin.assistant":"todos"});
  if (!(key in fields) && key !== "purin.settings" && key !== "purin.chat") return;
  if (!value || typeof value !== "object" || !("state" in value) || !value.state || typeof value.state !== "object" || Array.isArray(value.state)) throw new Error(`数据项 ${key} 缺少有效状态`);
  const state = value.state as Record<string, unknown>;
  if (fields[key] && !Array.isArray(state[fields[key]])) throw new Error(`数据项 ${key} 列表损坏`);
  const list=fields[key]?(state[fields[key]] as Record<string,unknown>[]):[];
  if(key!=="purin.apps"&&list.some(item=>!item||typeof item!=="object"||Array.isArray(item)))throw new Error(`数据项 ${key} 含无效条目`);
  if(key==="purin.wallet"){
    if(list.some(entry=>typeof entry.id!=="string"||typeof entry.key!=="string"||typeof entry.note!=="string"||!Number.isSafeInteger(entry.cents)||!Number.isFinite(entry.at))||new Set(list.map(entry=>entry.id)).size!==list.length||new Set(list.map(entry=>entry.key)).size!==list.length)throw new Error("钱包流水损坏");
    const balance=list.reduce((sum,entry)=>sum+Number(entry.cents),0);if(!Number.isSafeInteger(balance)||balance<0)throw new Error("钱包余额无效");
  }
  if(key==="purin.couples"&&list.some(space=>typeof space.characterId!=="string"||typeof space.date!=="string"||!Array.isArray(space.entries)||space.entries.some(entry=>!entry||typeof entry.id!=="string"||typeof entry.text!=="string"||!["message","wish","photo"].includes(entry.kind))))throw new Error("情侣空间损坏");
  if(key==="purin.health"&&list.some(entry=>typeof entry.id!=="string"||typeof entry.date!=="string"||typeof entry.note!=="string"||!["water","sleep","exercise","food","cycle"].includes(String(entry.kind))||!Number.isFinite(entry.value)))throw new Error("健康记录损坏");
  if(key==="purin.stories"&&(!Array.isArray(state.stories)||list.some(run=>typeof run.id!=="string"||!run.story||typeof run.story!=="object"||!Array.isArray((run.story as Record<string,unknown>).nodes)||!Array.isArray(run.log)||!run.log.length)))throw new Error("主线存档损坏");
  if(key==="purin.diary"&&list.some(entry=>typeof entry.id!=="string"||typeof entry.text!=="string"||typeof entry.date!=="string"||!Array.isArray(entry.sourceIds)))throw new Error("日记数据损坏");
  if (key === "purin.sms" && (state.messages as Record<string, unknown>[]).some(message => !message || ["id", "characterId", "text"].some(field => typeof message[field] !== "string") || !["in", "out"].includes(String(message.direction)) || !Number.isFinite(message.at) || typeof message.read !== "boolean")) throw new Error("短信数据损坏");
  if (key === "purin.settings") {
    const api = state.api as Record<string, unknown> | undefined;
    if (!api || ["baseUrl", "model", "provider"].some(field => typeof api[field] !== "string")) throw new Error("模型设置损坏");
  }
  if (key === "purin.chat") {
    if (!state.messages || typeof state.messages !== "object" || Array.isArray(state.messages)) throw new Error("聊天数据损坏");
    for (const messages of Object.values(state.messages)) if (!Array.isArray(messages) || messages.some(message => !message || typeof message.id !== "string" || typeof message.content !== "string" || !["user", "assistant"].includes(message.role))) throw new Error("聊天消息损坏");
  }
  if (key === "purin.characters" && (state.characters as Record<string, unknown>[]).some(character => !character || ["id", "name", "avatar", "tagline", "systemPrompt"].some(field => typeof character[field] !== "string"))) throw new Error("角色档案损坏");
}
export function parseFullBackup(json: string): FullBackup {
  if (json.length > 50 * 1024 * 1024) throw new Error("备份超过 50MB，请拆分资源后恢复");
  let raw: unknown; try { raw = JSON.parse(json); } catch { throw new Error("备份文件不是有效的 JSON"); }
  if (!raw || typeof raw !== "object") throw new Error("备份文件格式不正确");
  const pack = raw as Record<string, unknown>;
  if (pack.type !== "purin.backup" || (pack.version !== 1 && pack.version !== 2) || !pack.data || typeof pack.data !== "object" || Array.isArray(pack.data)) throw new Error("备份版本或数据格式不支持");
  const data: Record<string, string> = {};
  for (const [originalKey, value] of Object.entries(pack.data)) {
    if (!isPortableKey(originalKey)) continue;
    if (typeof value !== "string") throw new Error("备份中存在无效数据项");
    let parsed: unknown; try { parsed = JSON.parse(value); } catch { throw new Error(`数据项 ${originalKey} 不是有效 JSON`); }
    const key = originalKey.replace(/^my-phone\./, "purin.");
    validateState(key, parsed);
    const supportedVersion = key === "purin.apps" || key === "purin.settings" ? 2 : 1;
    if (parsed && typeof parsed === "object" && "version" in parsed && typeof parsed.version === "number" && parsed.version > supportedVersion) throw new Error(`数据项 ${originalKey} 版本较新，不能安全恢复`);
    if (originalKey.startsWith("my-phone.") && Object.hasOwn(pack.data, key)) continue;
    data[key] = portableValue(key, value);
  }
  const images = pack.version === 1 ? [] : pack.images;
  if (!Array.isArray(images)) throw new Error("图片备份格式不正确");
  const ids = new Set<string>();
  for (const image of images) {
    if (!image || typeof image.id !== "string" || !image.id || ids.has(image.id) || typeof image.dataUrl !== "string" || !/^data:image\/(png|jpeg|gif|webp);base64,/i.test(image.dataUrl) || !Number.isFinite(image.createdAt)) throw new Error("图片备份无效或 ID 重复");
    ids.add(image.id);
  }
  const audio = pack.audio ?? [];
  if (!Array.isArray(audio) || audio.some(item=>!item || typeof item.id!=="string" || !item.id || typeof item.dataUrl!=="string" || !/^data:audio\/[\w.+-]+;base64,/.test(item.dataUrl) || !Number.isFinite(item.createdAt)) || new Set(audio.map(item=>item.id)).size!==audio.length) throw new Error("音频备份无效");
  return { type: "purin.backup", version: 2, createdAt: typeof pack.createdAt === "number" ? pack.createdAt : Date.now(), data, images: images as StoredImage[], ...(Object.hasOwn(pack,"audio")?{audio}: {}) };
}

export async function createFullBackup(): Promise<FullBackup> {
  const basic = createBackup();
  const backup: FullBackup = { ...basic, version: 2, images: await listStoredImages(), audio: await listStoredAudios() };
  if (new Blob([JSON.stringify(backup)]).size > 50 * 1024 * 1024) throw new Error("备份超过 50MB，请先减少大图片资源");
  return backup;
}

export async function downloadFullBackup(): Promise<void> {
  const backup = await createFullBackup();
  downloadTextFile(`purin-backup-${Date.now()}.json`, JSON.stringify(backup, null, 2), "application/json;charset=utf-8");
}

function storageSnapshot(storage: Storage): Record<string, string> {
  const values: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) { const key = storage.key(i); if (key && isBackupKey(key)) { const value = storage.getItem(key); if (value !== null) values[key] = value; } }
  return values;
}

/** Writes rollback to the captured values if any localStorage mutation fails. */
export function replaceBackupData(storage: Storage, data: Record<string, string>): void {
  const previous = storageSnapshot(storage);
  const preserved = Object.fromEntries(Object.entries(previous).filter(([key]) => !isPortableKey(key)));
  function write(values: Record<string, string>) {
    for (const key of Object.keys(storageSnapshot(storage))) if (!Object.hasOwn(values, key)) storage.removeItem(key);
    for (const [key, value] of Object.entries(values)) storage.setItem(key, value);
  }
  try { write({ ...preserved, ...data }); }
  catch (error) { try { write(previous); } catch { throw new Error("存储不可写，回滚未完成；请保留原备份，恢复写入能力后重试"); } throw error; }
}

export async function restoreFullBackup(json: string): Promise<number> {
  const pack = parseFullBackup(json);
  const release = beginMaintenance();
  try {
  const previousImages = await listStoredImages();
  const previousAudio = pack.audio ? await listStoredAudios() : undefined;
  // v1 never contained images: keep existing ones when importing old exports.
  const legacy = (JSON.parse(json) as { version: number }).version === 1;
  if (!legacy) await replaceStoredImages(pack.images);
  try { if (pack.audio) await replaceStoredAudios(pack.audio); replaceBackupData(window.localStorage, pack.data); }
  catch (error) { if (!legacy) await replaceStoredImages(previousImages); if(previousAudio) await replaceStoredAudios(previousAudio); throw error; }
  return Object.keys(pack.data).length;
  } finally { release(); }
}
