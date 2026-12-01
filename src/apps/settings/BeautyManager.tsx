import { useEffect, useRef, useState } from "react";
import { parseBeautyPack, type BeautyPack } from "../../core/beauty-pack";
import { useBeautyStore } from "../../state/beautyStore";
import { useDesktopStore } from "../../state/desktopStore";
import { useWidgetsStore } from "../../state/widgetsStore";
import { getApps } from "../registry";
import { Section } from "../ui";
import { downloadTextFile } from "../../core/download";

const blank: BeautyPack = { type: "purin.beauty", version: 1, name: "我的外观", colors: {}, icons: {}, iconRadius: 16, cardRadius: 24 };
const fields = { "c-bg": "页面背景", "c-surface": "卡片背景", "c-text": "主要文字", "c-bubble-user": "我的气泡", "c-bubble-user-text": "气泡文字" };
export function BeautyManager() {
  const active = useBeautyStore(state => state.active);const previous = useBeautyStore(state => state.previous);
  const [draft, setDraft] = useState<BeautyPack>(active ?? blank);const [preview, setPreview] = useState<BeautyPack>(active ?? blank);
  const [notice, setNotice] = useState("");const [iconId, setIconId] = useState("chat");const input = useRef<HTMLInputElement>(null);
  const [previewFont, setPreviewFont] = useState<string>();
  useEffect(() => {
    setPreviewFont(undefined);if (!preview.font) return;let cancelled = false;
    const face = new FontFace("PurinPreview", `url(${preview.font})`);
    void face.load().then(loaded => { if (!cancelled) { document.fonts.add(loaded);setPreviewFont('"PurinPreview"'); } }).catch(() => { if (!cancelled) setNotice("预览字体无法加载，已使用系统字体"); });
    return () => { cancelled = true;document.fonts.delete(face); };
  }, [preview.font]);
  const parsed = () => parseBeautyPack(JSON.stringify(draft));
  const action = (work: () => void) => { try { work(); } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); } };
  async function asset(file: File, kind: "wallpaper" | "icon" | "font") {
    try {
      const limit = kind === "font" ? 768 : kind === "icon" ? 128 : 512;
      if (file.size > limit * 1024) throw new Error(`资源不能超过 ${limit}KB`);
      if (kind !== "font" && !/^image\/(png|jpeg|gif|webp)$/.test(file.type)) throw new Error("请选择 PNG/JPEG/GIF/WebP 图片");
      const extension = file.name.split(".").at(-1)?.toLowerCase();
      if (kind === "font" && !["woff", "woff2", "ttf"].includes(extension ?? "")) throw new Error("请选择 WOFF/WOFF2/TTF 字体");
      let data = await new Promise<string>((resolve, reject) => { const reader = new FileReader();reader.onload = () => resolve(String(reader.result));reader.onerror = () => reject(new Error("文件读取失败"));reader.readAsDataURL(file); });
      if (kind === "font") data = `data:font/${extension};base64,${data.split(",")[1]}`;
      setDraft(old => kind === "icon" ? { ...old, icons: { ...old.icons, [iconId]: data } } : { ...old, [kind]: data });setNotice("资源已加入草稿，请预览后应用");
    } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
  }
  return <Section title="用户美化包">
    <details><summary>自定义美化包{active ? ` · ${active.name}` : ""}</summary>
    <p className="field-hint">壁纸、浅白图标、字体和聊天气泡可以自己搭配。预览通过后再应用，包内资源可离线分享。</p>
    <label className="field"><span>美化包名称</span><input aria-label="美化包名称" maxLength={40} value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
    {Object.entries(fields).map(([key, label]) => <label className="field" key={key}><span>{label}</span><input aria-label={label} placeholder="#ffffff" value={draft.colors[key] ?? ""} onChange={event => { const colors = { ...draft.colors };if (event.target.value.trim()) colors[key] = event.target.value.trim();else delete colors[key];setDraft({ ...draft, colors }); }} /></label>)}
    <label className="field"><span>图标圆角</span><input aria-label="图标圆角" type="range" min={8} max={28} value={draft.iconRadius} onChange={event => setDraft({ ...draft, iconRadius: Number(event.target.value) })} /></label>
    <label className="field"><span>卡片圆角</span><input aria-label="卡片圆角" type="range" min={6} max={32} value={draft.cardRadius} onChange={event => setDraft({ ...draft, cardRadius: Number(event.target.value) })} /></label>
    <label className="field"><span>壁纸（最多 512KB）</span><input aria-label="美化壁纸" type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={event => { const file = event.target.files?.[0];if (file) void asset(file, "wallpaper");event.target.value = ""; }} /></label>
    <label className="field"><span>字体（最多 768KB，建议子集）</span><input aria-label="美化字体" type="file" accept=".woff,.woff2,.ttf" onChange={event => { const file = event.target.files?.[0];if (file) void asset(file, "font");event.target.value = ""; }} /></label>
    <label className="field"><span>要替换的应用</span><select aria-label="美化应用" value={iconId} onChange={event => setIconId(event.target.value)}>{getApps().map(app => <option key={app.id} value={app.id}>{app.name}</option>)}</select></label>
    <label className="field"><span>应用图标（最多 128KB）</span><input aria-label="美化图标" type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={event => { const file = event.target.files?.[0];if (file) void asset(file, "icon");event.target.value = ""; }} /></label>
    <div className="editor-actions"><button type="button" onClick={() => setDraft({ ...draft, wallpaper: undefined, font: undefined, icons: {} })}>清除草稿图片和字体</button>
      <button type="button" onClick={() => { const desktop = useDesktopStore.getState();setDraft({ ...draft, desktop: { order: desktop.order, hidden: desktop.hidden, dock: desktop.dock, pageSize: desktop.pageSize }, widgets: useWidgetsStore.getState().widgets });setNotice("已加入当前布局和组件；应用此包会替换布局"); }}>加入当前布局与组件</button></div>
    <div className="beauty-preview" aria-label="美化预览" style={{ fontFamily: previewFont ?? "system-ui", color: preview.colors["c-text"] ?? "#303640", background: preview.wallpaper ? `url(${preview.wallpaper}) center / cover` : preview.colors["c-bg"] ?? "#edf0f5" }}>
      <strong>{preview.name}</strong><div className="beauty-preview-icons">{["chat", "contacts", "settings"].map(id => <span key={id} style={{ borderRadius: preview.iconRadius, position: "relative" }}>◇{preview.icons[id] && <img src={preview.icons[id]} alt="预览图标" style={{ position: "absolute", inset: 0 }} onError={event => { event.currentTarget.style.display = "none"; }} />}</span>)}</div>
      <p style={{ background: preview.colors["c-bubble-user"] ?? "#ffffff", color: preview.colors["c-bubble-user-text"] ?? "#303640", borderRadius: preview.cardRadius, padding: 12 }}>今天，也想和你聊聊天。</p>
      {preview.font && <small>Purin · Stay close. 自定义字体预览</small>}
    </div>
    <p className="field-hint">整包最多 1.5MB。撤销本次美化会恢复应用前的外观、布局与组件（当前会话）。</p>
    <div className="editor-actions"><button type="button" onClick={() => action(() => { setPreview(parsed());setNotice("预览已更新，尚未应用"); })}>预览美化包</button>
      <button type="button" onClick={() => action(() => { const pack = parsed();useBeautyStore.getState().apply(pack);setPreview(pack);setNotice("美化包已应用"); })}>应用美化包</button>
      <button type="button" disabled={!previous} onClick={() => { useBeautyStore.getState().undo();setNotice("已撤销本次美化"); }}>撤销本次美化</button>
      <button type="button" onClick={() => { useBeautyStore.getState().clear();setNotice("已恢复系统外观，保留桌面布局"); }}>恢复系统外观</button>
      <button type="button" onClick={() => action(() => downloadTextFile("purin-beauty.json", JSON.stringify(parsed(), null, 2), "application/json"))}>导出美化包</button>
      <button type="button" onClick={() => input.current?.click()}>导入美化包</button>
    </div>
    <input ref={input} aria-label="导入美化包文件" type="file" accept=".json,application/json" className="hidden-file" onChange={event => { const file = event.target.files?.[0];event.target.value = "";if (!file) return;if (file.size > 1_500_000) { setNotice("美化包不能超过 1.5MB");return; }void file.text().then(text => { const pack = parseBeautyPack(text);setDraft(pack);setPreview(pack);setNotice("美化包已导入预览，尚未应用"); }).catch(error => setNotice(error instanceof Error ? error.message : String(error))); }} />
    <p role="status">{notice}</p>
    </details>
  </Section>;
}
