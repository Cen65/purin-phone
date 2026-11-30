"use client";

import { useState } from "react";
import { Check, Layers, MessageCircle, Music2, Settings, Sparkles } from "lucide-react";
import { normalizeThemeProfile, type ThemeProfile } from "@/lib/theme-types";

const designs = [
  { id: "liquid", title: "流光玻璃", caption: "通透材质 · 悬浮导航 · 柔和光影", text: "让内容透过界面呼吸。圆润的悬浮控件，清晰而轻盈。" },
  { id: "porcelain", title: "柔瓷空间", caption: "实体卡片 · 细腻浮雕 · 安静留白", text: "用细腻的实体表面承载日常，让每一次触碰都更踏实。" },
  { id: "editorial", title: "序章", caption: "杂志排版 · 直线轮廓 · 文字优先", text: "像翻开一本私人刊物。克制的线条，让故事成为主角。" },
] as const;

export function DesignStudio({ draft, onChange, onApply }: {
  draft: ThemeProfile;
  onChange: (next: ThemeProfile) => void;
  onApply: (next: ThemeProfile) => Promise<void> | void;
}) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const selected = designs.find(d => d.id === draft.designStyle) || designs[0];
  async function apply() {
    setSaving(true); setMessage("");
    try { await onApply(draft); setMessage("设计已保存"); }
    catch { setMessage("保存失败，请重试"); }
    finally { setSaving(false); }
  }
  return <section className="design-studio" aria-label="整体设计风格">
    <div className="design-studio-heading"><span><Sparkles size={14} /> DESIGN STUDIO</span><Layers size={20} /></div>
    <h2>你的手机，你的风格。</h2>
    <p>从材质到排版，重新定义每一个日常。</p>
    <div className="design-options" role="group" aria-label="选择设计">
      {designs.map(design => <button type="button" key={design.id} className="design-option" data-selected={selected.id === design.id} aria-pressed={selected.id === design.id}
        onClick={() => { onChange(normalizeThemeProfile({ ...draft, designStyle: design.id })); setMessage(""); }}>
        <span className="design-mini" data-design={design.id} aria-hidden="true"><span /><span /><i /><i /><i /></span>
        <span className="design-option-label">{design.title}{selected.id === design.id && <Check size={14} />}</span>
      </button>)}
    </div>
    <div className="design-preview" data-design={selected.id} aria-label={`${selected.title}预览`}>
      <div className="design-preview-top"><span>9:41</span><span>● ● ●</span></div>
      <small>MONDAY, NOVEMBER 30</small><h3>留一点时间，<br />给喜欢的人。</h3>
      <div className="design-preview-card"><MessageCircle size={20} /><div><strong>今天，也想听你说</strong><span>每一个平凡瞬间，都值得被记住。</span></div></div>
      <div className="design-preview-dock"><MessageCircle /><Music2 /><Settings /></div>
    </div>
    <div className="design-description"><strong>{selected.caption}</strong><p>{selected.text}</p></div>
    <button className="design-apply" type="button" disabled={saving} onClick={() => void apply()}>{saving ? "正在保存…" : "保存整体设计"}</button>
    <span role="status" className="design-status">{message}</span>
    <a className="design-purin-link" href="/purin/">打开 Purin · 布丁兔与轻量手机</a>
  </section>;
}
