import { useEffect, useRef, useState } from "react";
import { useSmsStore } from "../../state/smsStore";
import { useCharactersStore } from "../../state/charactersStore";
import { useStoryStore } from "../../state/storyStore";
import { usePhoneStore } from "../../state/phoneStore";
import { requestSms } from "../../ai/sms";
import { AvatarView } from "../../core/avatars";
import { Icon } from "../../core/icons";
import { StoryChannel, WorldModeSelector } from "../../phone/StoryChannel";
import "../../styles/messages.css";

export default function MessagesApp() {
  const store = useSmsStore();
  const characters = useCharactersStore(state => state.characters);
  const activeStory = useStoryStore(state => state.activeRunId);
  const [selected, select] = useState("");
  const [query, search] = useState("");
  const [picker, showPicker] = useState(false);
  const [settings, showSettings] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [messageMenu, setMessageMenu] = useState<string>();
  const abort = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const character = characters.find(item => item.id === selected);
  const messages = store.messages.filter(message => message.characterId === selected);
  const unread = messages.filter(message => !message.read).length;
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { if (selected) store.read(selected); }, [selected, unread]);
  useEffect(() => { bottom.current?.scrollIntoView({block:"nearest"}); }, [selected,messages.length]);
  function open(id: string) { select(id); showPicker(false); setDraft(""); setError(""); }
  async function incoming() {
    if (!character || busy) return;
    const controller = new AbortController(); abort.current = controller; setBusy(true); setError("");
    try { await requestSms(character.id,controller.signal); }
    catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "来信失败，请重试"); }
    finally { setBusy(false); }
  }
  const threads = [...new Set(store.messages.map(message=>message.characterId))].map(id => {
    const role = characters.find(item=>item.id===id); const history=store.messages.filter(message=>message.characterId===id);
    return {id,role,last:history.at(-1)!,unread:history.filter(message=>!message.read).length};
  }).filter(thread=>(thread.role?.name??"已删除角色").includes(query)||thread.last.text.includes(query)).sort((a,b)=>b.last.at-a.last.at);
  return <div className="messages-app">
    <header className="messages-header"><button aria-label={character?"返回短信列表":"回到桌面"} disabled={busy} onClick={()=>character?select(""):usePhoneStore.getState().goHome()}><Icon name="back" size={22}/>{character?"信息":"桌面"}</button>{character?<div className="messages-person"><AvatarView avatar={character.avatar} size={30}/><strong>{character.name}</strong></div>:<span/>}<button aria-label={character?"让角色回复短信":activeStory?"短信世界设置":"新建短信"} disabled={busy} onClick={()=>character?void incoming():activeStory?showSettings(!settings):showPicker(true)}><Icon name={character?"sparkle":activeStory?"settings":"edit"} size={23}/></button></header>
    {settings && <WorldModeSelector/>}
    {activeStory ? <StoryChannel kind="sms"/> : character ? <>
      <div className="messages-conversation" aria-label="短信记录"><div className="messages-date">与 {character.name} 的短信</div>{!messages.length&&<p className="messages-empty-small">从一句问候开始吧。</p>}{messages.map(message=><div className={`messages-line ${message.direction==="out"?"out":"in"}`} key={message.id}><button className="messages-bubble" aria-label={`短信${message.text}`} onClick={()=>setMessageMenu(messageMenu===message.id?undefined:message.id)}>{message.text}</button>{messageMenu===message.id&&<button className="messages-delete" aria-label={`删除短信${message.text}`} onClick={()=>{if(confirm("删除这条短信？其来源也将撤回。"))store.remove(message.id);setMessageMenu(undefined);}}>删除</button>}</div>)}<div ref={bottom}/></div>
      {error&&<div className="messages-error" role="alert">{error}<button disabled={busy} onClick={()=>void incoming()}>重试</button></div>}
      {busy&&<div className="messages-generating">对方正在编写短信…<button onClick={()=>abort.current?.abort()}>停止短信生成</button></div>}
      <footer className="messages-input"><textarea aria-label="短信正文" placeholder="短信" rows={1} maxLength={2000} disabled={busy} value={draft} onChange={event=>setDraft(event.target.value)}/><button aria-label="发送短信" disabled={!draft.trim()||busy} onClick={()=>{try{store.add(selected,"out",draft);setDraft("");setError("");}catch(e){setError(String(e));}}}><Icon name="send" size={20}/></button></footer>
    </> : <main className="messages-inbox"><div className="messages-title"><h1>信息</h1><button aria-label="短信世界设置" onClick={()=>showSettings(!settings)}><Icon name="settings" size={19}/></button></div><label className="message-search"><Icon name="search" size={18}/><input aria-label="搜索短信" placeholder="搜索" value={query} onChange={event=>search(event.target.value)}/></label>{threads.length?threads.map(thread=><div className="messages-thread" key={thread.id}><button onClick={()=>thread.role?open(thread.id):undefined}><span className="messages-unread">{thread.unread>0?"●":""}</span><AvatarView avatar={thread.role?.avatar??""} size={44}/><span className="messages-thread-main"><strong>{thread.role?.name??"已删除角色"}</strong><span>{thread.last.text}</span></span><small>{new Date(thread.last.at).toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit"})} ›</small></button>{!thread.role&&<button onClick={()=>{if(confirm("删除失效角色的短信？"))store.clear(thread.id);}}>删除失效短信</button>}</div>):<section className="messages-empty"><Icon name="comment" size={42}/><h2>{query ? "没有找到短信" : "保持联系，从这里开始"}</h2><p>{query ? "试试搜索联系人名字或短信内容。" : "与角色交换短信，留下每一段日常。"}</p>{!query && <button onClick={()=>showPicker(true)}>开始对话</button>}</section>}</main>}
    {picker&&<div className="messages-picker" role="dialog" aria-modal="true" aria-label="新短信联系人"><header><button onClick={()=>showPicker(false)}>取消</button><strong>新信息</strong></header><label>收件人<select aria-label="短信联系人" value="" onChange={event=>open(event.target.value)}><option value="">选择角色</option>{characters.map(role=><option key={role.id} value={role.id}>{role.name}</option>)}</select></label><div>{characters.map(role=><button className="messages-contact" key={role.id} onClick={()=>open(role.id)}><AvatarView avatar={role.avatar} size={38}/><span>{role.name}</span><Icon name="plus" size={17}/></button>)}</div>{!characters.length&&<p>先到联系人创建一个角色。</p>}</div>}
  </div>;
}
