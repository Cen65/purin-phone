import { WorldModeSelector, StoryChannel } from "../../phone/StoryChannel";
import { useStoryStore } from "../../state/storyStore";
import { useEffect, useRef, useState } from "react";
import { useCharactersStore } from "../../state/charactersStore";
import { useSmsStore } from "../../state/smsStore";
import { requestSms } from "../../ai/sms";
import { AvatarView } from "../../core/avatars";

function DailySmsApp() {
  const characters = useCharactersStore(state => state.characters);
  const sms = useSmsStore();
  const [selected, select] = useState(""); const [draft, setDraft] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const character = characters.find(item => item.id === selected);
  const messages = sms.messages.filter(message => message.characterId === selected);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { if (selected) sms.read(selected); }, [selected, sms.messages.filter(message => message.characterId === selected && !message.read).length]);
  async function generate() {
    if (busy || !character) return;
    const controller = new AbortController(); abort.current = controller; setBusy(true); setError("");
    try { await requestSms(selected, controller.signal); } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "短信失败，请重试"); } finally { setBusy(false); }
  }
  return <div className="sms-app" style={{ padding: 16, overflowY: "auto", height: "100%" }}>
    <p className="field-hint">虚拟角色短信 · 与聊天共享已发生事件和记忆，短信记录独立保存。</p>
    {!character ? <><h2>短信收件箱</h2><label className="field">新短信联系人<select aria-label="短信联系人" value="" onChange={event => { select(event.target.value); setError(""); }}><option value="">选择角色</option>{characters.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      {!sms.messages.length && <p>还没有短信，选择联系人开始。</p>}
      {[...new Set(sms.messages.map(message => message.characterId))].map(id => { const sender = characters.find(item => item.id === id); const thread = sms.messages.filter(message => message.characterId === id); return <article key={id} className="section"><button type="button" className="secondary" onClick={() => { select(id); setError(""); }}>{sender?.name ?? "已删除的角色"} · {thread.filter(message => !message.read).length} 未读</button><p>{thread.at(-1)?.text}</p>{!sender && <button type="button" onClick={() => { if (confirm("删除该角色全部短信？")) sms.clear(id); }}>删除失效短信</button>}</article>; })}</> : <>
      <button type="button" className="secondary" disabled={busy} onClick={() => { select(""); setDraft(""); setError(""); }}>返回短信列表</button><h2><AvatarView avatar={character.avatar} /> {character.name}</h2>
      {!messages.length && <p>暂无短信。</p>}
      <div aria-label="短信记录">{messages.map(message => <article className="section" key={message.id}><small>{message.direction === "out" ? "我" : character.name} · {new Date(message.at).toLocaleString()}</small><p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{message.text}</p><button type="button" aria-label={`删除短信${message.text}`} disabled={busy} onClick={() => { if (confirm("删除这条短信？其记忆来源也会撤回。")) sms.remove(message.id); }}>删除</button></article>)}</div>
      <label className="field">短信正文<textarea aria-label="短信正文" maxLength={2000} value={draft} disabled={busy} onChange={event => setDraft(event.target.value)} /></label>
      <button type="button" disabled={busy || !draft.trim()} onClick={() => { try { sms.add(selected, "out", draft); setDraft(""); setError(""); } catch (e) { setError(String(e)); } }}>发送短信</button>
      <button type="button" className="secondary" disabled={busy} onClick={() => void generate()}>{busy ? "编写中…" : "让角色回复短信"}</button>
      {busy && <button type="button" onClick={() => abort.current?.abort()}>停止短信生成</button>}
      {error && <p role="alert">{error}</p>}
    </>}
  </div>;
}

export default function SmsApp() { const active=useStoryStore(state=>state.activeRunId); return <div style={{height:"100%",display:"flex",flexDirection:"column",minHeight:0}}><WorldModeSelector/><div style={{flex:1,minHeight:0}}>{active?<StoryChannel kind="sms"/>:<DailySmsApp/>}</div></div>; }