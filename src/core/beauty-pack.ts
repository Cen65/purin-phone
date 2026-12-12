import { canPlaceWidget, type DesktopWidget } from "./widget-layout";
export const BEAUTY_COLOR_KEYS = ["c-bg", "c-surface", "c-surface-2", "c-text", "c-text-dim", "c-border", "c-accent", "c-accent-soft", "c-bubble-user", "c-bubble-user-text", "c-bubble-ai"] as const;
export interface BeautyPack {
  type: "purin.beauty"; version: 1; name: string;
  colors: Record<string, string>; icons: Record<string, string>;
  iconStyle?: "gel" | "mist" | "ink"; wallpaper?: string; font?: string; iconRadius: number; cardRadius: number;
  desktop?: { order: string[]; hidden: string[]; dock: string[]; pageSize: number };
  widgets?: DesktopWidget[];
}
const image = (value: unknown) => typeof value === "string" && value.length <= 700_000 && /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
const color = (value: string) => /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value) || /^(rgb|rgba|hsl|hsla)\([\d.,%+\- /]+\)$/.test(value) || ["white", "black", "transparent"].includes(value);
const ids = (value: unknown): string[] => {
  if (!Array.isArray(value) || value.length > 100 || value.some(id => typeof id !== "string" || !/^[\w.-]{1,80}$/.test(id))) throw new Error("桌面布局中的应用 ID 不正确");
  return [...new Set(value as string[])];
};
export function parseBeautyPack(json: string): BeautyPack {
  if (json.length > 1_500_000) throw new Error("美化包不能超过 1.5MB，请压缩图片或使用字体子集");
  let raw: unknown;try { raw = JSON.parse(json); } catch { throw new Error("美化包不是有效 JSON"); }
  if (!raw || typeof raw !== "object") throw new Error("美化包格式不正确");
  const data = raw as Record<string, unknown>;
  if (data.type !== "purin.beauty" || data.version !== 1 || typeof data.name !== "string" || !data.name.trim()) throw new Error("美化包类型或版本不支持");
  const colors: Record<string, string> = {};const icons: Record<string, string> = Object.create(null);
  if (data.colors !== undefined && (!data.colors || typeof data.colors !== "object" || Array.isArray(data.colors))) throw new Error("颜色格式不正确");
  for (const [key, value] of Object.entries(data.colors ?? {})) {
    if (!(BEAUTY_COLOR_KEYS as readonly string[]).includes(key) || typeof value !== "string" || !color(value)) throw new Error("美化包包含不支持的颜色变量或表达式");
    colors[key] = value;
  }
  if (data.icons !== undefined && (!data.icons || typeof data.icons !== "object" || Array.isArray(data.icons))) throw new Error("图标格式不正确");
  for (const [key, value] of Object.entries(data.icons ?? {})) {
    if (!/^[\w.-]{1,80}$/.test(key) || !image(value) || Object.keys(icons).length >= 64) throw new Error("图标必须是本地栅格图片，且最多 64 个");
    icons[key] = value as string;
  }
  const pack: BeautyPack = { type: "purin.beauty", version: 1, name: data.name.trim().slice(0, 40), colors, icons,
    iconRadius: typeof data.iconRadius === "number" && Number.isFinite(data.iconRadius) ? Math.max(8, Math.min(28, data.iconRadius)) : 16,
    cardRadius: typeof data.cardRadius === "number" && Number.isFinite(data.cardRadius) ? Math.max(6, Math.min(32, data.cardRadius)) : 24 };
  if(data.iconStyle==="mist"||data.iconStyle==="ink"||data.iconStyle==="gel")pack.iconStyle=data.iconStyle;
  if (data.wallpaper !== undefined) { if (!image(data.wallpaper)) throw new Error("壁纸必须是 512KB 以内的 PNG/JPEG/GIF/WebP 本地图片");pack.wallpaper = data.wallpaper as string; }
  if (data.font !== undefined) { if (typeof data.font !== "string" || data.font.length > 1_050_000 || !/^data:font\/(woff2?|ttf);base64,[A-Za-z0-9+/]+={0,2}$/.test(data.font)) throw new Error("字体必须是 768KB 以内的 WOFF/WOFF2/TTF");pack.font = data.font; }
  if (data.desktop !== undefined) {
    if (!data.desktop || typeof data.desktop !== "object") throw new Error("桌面布局无效");
    const layout = data.desktop as Record<string, unknown>;
    pack.desktop = { order: ids(layout.order), hidden: ids(layout.hidden), dock: ids(layout.dock).slice(0, 4), pageSize: [4, 8, 12].includes(Number(layout.pageSize)) ? Number(layout.pageSize) : 8 };
  }
  if (data.widgets !== undefined) {
    if (!Array.isArray(data.widgets) || data.widgets.length > 8) throw new Error("组件布局无效");
    const widgets: DesktopWidget[] = [];
    for (const widget of data.widgets) {
      if (!widget || typeof widget.id !== "string" || widgets.some(item => item.id === widget.id) || !["clock", "calendar", "profile", "anniversary"].includes(widget.kind) || !canPlaceWidget(widgets, widget)) throw new Error("组件布局重叠或超出边界");
      widgets.push({ id: widget.id, kind: widget.kind, row: widget.row, col: widget.col, size: widget.size, characterId: typeof widget.characterId === "string" ? widget.characterId : undefined, date: typeof widget.date === "string" ? widget.date : undefined, title: typeof widget.title === "string" ? widget.title.slice(0, 30) : undefined });
    }
    pack.widgets = widgets;
  }
  return pack;
}
