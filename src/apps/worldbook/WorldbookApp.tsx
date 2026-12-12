import { useRef, useState } from "react";
import { validateWorldbookEntry } from "../../core/worldbook-validation";
import type { AppProps } from "../types";
import {
  useWorldbookStore,
} from "../../state/worldbookStore";
import { useCharactersStore } from "../../state/charactersStore";
import { useGroupsStore } from "../../state/groupsStore";
import {
  parseWorldbookJson,
  parseWorldbookText,
  worldbookToJson,
  collectWorldbookContext,
  type Worldbook,
  type WorldbookEntry,
  type WorldbookEntryMode,
  type WorldbookEntryPosition,
} from "../../core/worldbook";
import { downloadTextFile } from "../../core/download";
import { Icon } from "../../core/icons";
import { AvatarView } from "../../core/avatars";
import { bus } from "../../core/events";
import { usePhoneStore } from "../../state/phoneStore";
import "../../styles/worldbooks.css";

/**
 * 世界书 App（P3）：背景知识库。
 * 书 → 条目（常驻/关键词/正则 + 优先级 + 插入位置），绑定到角色或群。
 * 触发与注入逻辑在 core/worldbook.ts + ai/chatRunner.ts，本组件只做管理界面。
 */

const MODE_LABELS: Record<WorldbookEntryMode, string> = {
  always: "常驻",
  keyword: "关键词",
  regex: "正则",
};
const POSITION_LABELS: Record<WorldbookEntryPosition, string> = {
  system: "设定区",
  context: "近对话",
};

export default function WorldbookApp(_props: AppProps) {
  const [bookId,setBookId]=useState<string>();const books=useWorldbookStore(state=>state.books);const book=books.find(item=>item.id===bookId);
  return <div className="worldbooks-app">{book?<BookEditor key={book.id} book={book} onBack={()=>setBookId(undefined)}/>:<BookList onOpen={setBookId}/>}</div>;
}
function BookList({onOpen}:{onOpen:(id:string)=>void}) {
  const books=useWorldbookStore(s=>s.books);const characters=useCharactersStore(s=>s.characters);const [query,setQuery]=useState("");const [more,setMore]=useState(false);const fileRef=useRef<HTMLInputElement>(null);
  async function importFile(file:File){try{const text=await file.text();const draft=file.name.endsWith('.json')?parseWorldbookJson(text):parseWorldbookText(text);const book=useWorldbookStore.getState().importBook({...draft,name:draft.name||file.name.replace(/\.[^.]+$/,"")});bus.emit("notify",{appId:"worldbook",title:"导入成功",body:`「${book.name}」${book.entries.length}个条目`});}catch(e){bus.emit("notify",{kind:"error",title:"导入失败",body:e instanceof Error?e.message:"读取失败"});}}
  return <><header className="lore-nav"><button aria-label="返回桌面" onClick={()=>usePhoneStore.getState().goHome()}><Icon name="back" size={22}/>桌面</button><span/><button aria-label="世界书更多操作" onClick={()=>setMore(!more)}>•••</button><button aria-label="新建世界书" onClick={()=>onOpen(useWorldbookStore.getState().addBook("新世界书").id)}><Icon name="plus" size={24}/></button></header><main className="lore-scroll"><h1 className="lore-heading">世界书</h1><p className="lore-subtitle">为你们的故事，收好每一条设定。</p><label className="lore-search"><Icon name="search" size={17}/><input aria-label="搜索世界书" placeholder="搜索书名" value={query} onChange={e=>setQuery(e.target.value)}/></label>{more&&<button className="lore-import" onClick={()=>fileRef.current?.click()}><Icon name="download" size={18}/>导入世界书（JSON / TXT / Markdown）</button>}<input ref={fileRef} className="hidden-file" type="file" aria-label="导入世界书文件" accept=".json,.txt,.md" onChange={e=>{const file=e.target.files?.[0];if(file)void importFile(file);e.target.value="";}}/>{books.filter(book=>book.name.includes(query)).length?<div className="lore-library">{books.filter(book=>book.name.includes(query)).map(book=><button className="lore-book" key={book.id} onClick={()=>onOpen(book.id)}><div className="lore-book-cover"><Icon name="worldbook" size={37}/><strong>{book.name||"未命名世界书"}</strong><small>{book.entries.length} 条设定</small></div><h2>{book.name||"未命名世界书"}</h2><p>{characters.filter(role=>role.worldbookIds?.includes(book.id)).map(role=>role.name).join("、")||"尚未绑定角色"}</p></button>)}</div>:<section className="lore-empty"><Icon name="worldbook" size={40}/><h2>{query?"没有找到世界书":"你的故事，从这里开始"}</h2><p>创建一本世界书，或导入已有的设定。</p></section>}</main></>;
}
function BookEditor({book,onBack}:{book:Worldbook;onBack:()=>void}) {
  const characters=useCharactersStore(s=>s.characters);const groups=useGroupsStore(s=>s.groups);const store=useWorldbookStore();const [settings,setSettings]=useState(book.name==="新世界书"&&!book.entries.length);const [reading,setReading]=useState<string>();const [editing,setEditing]=useState<string>();const [creating,setCreating]=useState(false);const [query,setQuery]=useState("");const [testText,setTestText]=useState("");
  const entry=book.entries.find(item=>item.id===reading);const editingEntry=book.entries.find(item=>item.id===editing);const result=collectWorldbookContext([book],testText);const triggered=[...(`${result.system}\n${result.context}`).matchAll(/【([^】]+)】/g)].map(match=>match[1]);
  function toggleCharacter(id:string){const role=characters.find(item=>item.id===id);if(role)useCharactersStore.getState().updateCharacter(id,{worldbookIds:role.worldbookIds?.includes(book.id)?role.worldbookIds.filter(value=>value!==book.id):[...(role.worldbookIds??[]),book.id]});}
  function toggleGroup(id:string){const group=groups.find(item=>item.id===id);if(group)useGroupsStore.getState().updateGroup(id,{worldbookIds:group.worldbookIds?.includes(book.id)?group.worldbookIds.filter(value=>value!==book.id):[...(group.worldbookIds??[]),book.id]});}
  return <><header className="lore-nav"><button aria-label="返回世界书列表" onClick={()=>entry?setReading(undefined):onBack()}><Icon name="back" size={22}/>{entry?"目录":"书库"}</button><span/><button aria-label="世界书设置" onClick={()=>setSettings(true)}><Icon name="settings" size={21}/></button></header><main key={[reading].join(":")} className="lore-scroll">{entry?<article className="lore-reading"><small>{MODE_LABELS[entry.mode]} · {POSITION_LABELS[entry.position]} · {entry.enabled?"已启用":"已停用"}</small><h1>{entry.title}</h1><p>{entry.content}</p>{entry.mode!=="always"&&<div className="lore-entry-meta">{entry.mode==="keyword"?`触发词：${entry.keys.join("、")}`:`正则：${entry.pattern}`}</div>}<div className="lore-reading-actions"><button onClick={()=>setEditing(entry.id)}>编辑条目</button><button onClick={()=>store.updateEntry(book.id,entry.id,{enabled:!entry.enabled})}>{entry.enabled?"停用":"启用"}</button><button onClick={()=>{if(confirm(`删除条目「${entry.title}」？`)){store.removeEntry(book.id,entry.id);setReading(undefined);}}}>删除条目</button></div></article>:<><div className="lore-book-hero"><Icon name="worldbook" size={40}/><h1>{book.name||"未命名世界书"}</h1><p>{book.entries.length} 条设定 · {characters.filter(role=>role.worldbookIds?.includes(book.id)).length} 位角色关联</p></div><div className="lore-entry-toolbar"><label className="lore-search"><Icon name="search" size={17}/><input aria-label="搜索条目" placeholder="搜索设定" value={query} onChange={e=>setQuery(e.target.value)}/></label><button aria-label="新增条目" onClick={()=>setCreating(true)}><Icon name="plus" size={23}/></button></div>{book.entries.filter(item=>(item.title+item.content).includes(query)).length?<section className="lore-entry-list">{book.entries.filter(item=>(item.title+item.content).includes(query)).map(item=><button key={item.id} onClick={()=>setReading(item.id)}><span><strong>{item.title}</strong><p>{item.content}</p><small>{MODE_LABELS[item.mode]} · {item.enabled?"启用中":"已停用"}</small></span><Icon name="back" size={14}/></button>)}</section>:<section className="lore-empty"><h2>{query?"没有匹配的设定":"还没有条目"}</h2><p>从一个地点、一段背景，开始完善你的世界。</p></section>}</>}</main>{settings&&<div className="lore-sheet" role="dialog" aria-modal="true" aria-label="世界书设置"><header><strong>世界书设置</strong><button onClick={()=>setSettings(false)}>完成</button></header><div><label className="field">名称<input aria-label="世界书名称" maxLength={100} value={book.name} onChange={e=>store.updateBook(book.id,{name:e.target.value})}/></label><h2>绑定角色</h2><p className="lore-hint">绑定后，角色在对话中会参考这本书。</p><div className="lore-bindings">{characters.map(role=><button key={role.id} className="chip" aria-pressed={role.worldbookIds?.includes(book.id)??false} onClick={()=>toggleCharacter(role.id)}><AvatarView avatar={role.avatar} size={25}/>{role.name}<span>{role.worldbookIds?.includes(book.id)?"已绑定":"绑定"}</span></button>)}</div>{groups.length>0&&<><h2>绑定群聊</h2><div className="lore-bindings">{groups.map(group=><button key={group.id} aria-pressed={group.worldbookIds?.includes(book.id)??false} onClick={()=>toggleGroup(group.id)}>{group.name}<span>{group.worldbookIds?.includes(book.id)?"已绑定":"绑定"}</span></button>)}</div></>}<h2>触发测试</h2><textarea aria-label="世界书触发测试" placeholder="例如：我们明天去咖啡店见面吧" value={testText} onChange={e=>setTestText(e.target.value)}/>{testText.trim()&&<p className="lore-hint">{triggered.length?`命中：${triggered.join("、")}`:"没有条目命中"}</p>}<button className="lore-export" onClick={()=>downloadTextFile(`${book.name}.世界书.json`,worldbookToJson(book),"application/json;charset=utf-8")}><Icon name="download" size={18}/>导出 JSON</button><button className="lore-delete" onClick={()=>{if(confirm(`删除世界书「${book.name}」？绑定会一并解除。`)){store.removeBook(book.id);onBack();}}}>删除这本书</button></div></div>}{(creating||editingEntry)&&<div className="lore-sheet" role="dialog" aria-modal="true" aria-label="世界书条目编辑"><header><strong>{creating?"新设定":"编辑设定"}</strong><button onClick={()=>{setCreating(false);setEditing(undefined);}}>关闭</button></header><div><EntryEditor key={editingEntry?.id??"new"} initial={editingEntry??{title:"",content:"",mode:"keyword",keys:[],pattern:"",priority:0,enabled:true,position:"system"}} onCancel={()=>{setCreating(false);setEditing(undefined);}} onSave={draft=>{if(editingEntry)store.updateEntry(book.id,editingEntry.id,draft);else store.addEntry(book.id,draft);setCreating(false);setEditing(undefined);}}/></div></div>}</>;
}

type EntryDraft = Omit<WorldbookEntry, "id">;

function EntryEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial: EntryDraft;
  onSave: (draft: EntryDraft) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<EntryDraft>({ ...initial, keys: [...initial.keys] });
  const [keysText, setKeysText] = useState(initial.keys.join(", "));
  const keys = keysText.split(/[,，、]/).map(key => key.trim()).filter(Boolean);
  const validation = validateWorldbookEntry({ ...draft, keys });

  const save = () => {
    if (validation) return;
    onSave({
      ...draft,
      title: draft.title.trim(),
      keys,
      priority: Math.max(-100, Math.min(100, Math.round(draft.priority))),
    });
  };

  return (
    <div className="wb-entry-editor">
      <div className="editor-row">
        <label className="field">
          <span className="field-label">条目名</span>
          <input
            value={draft.title}
            placeholder="例如：月光学院"
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
        </label>
        <label className="field wb-priority">
          <span className="field-label">优先级</span>
          <input
            type="number"
            min={-100}
            max={100}
            value={draft.priority}
            onChange={(e) => setDraft({ ...draft, priority: Number(e.target.value) || 0 })}
          />
        </label>
      </div>
      <div className="editor-row">
        <label className="field">
          <span className="field-label">触发方式</span>
          <select value={draft.mode} onChange={(e) => setDraft({ ...draft, mode: e.target.value as WorldbookEntryMode })}>
            <option value="keyword">关键词（最近对话提到才触发）</option>
            <option value="always">常驻（每次都注入）</option>
            <option value="regex">正则（灵活匹配）</option>
          </select>
        </label>
        <label className="field">
          <span className="field-label">插入位置</span>
          <select
            value={draft.position}
            onChange={(e) => setDraft({ ...draft, position: e.target.value as WorldbookEntryPosition })}
          >
            <option value="system">设定区（世界观类）</option>
            <option value="context">近对话（临时背景类）</option>
          </select>
        </label>
      </div>
      {draft.mode === "keyword" && (
        <label className="field">
          <span className="field-label">触发词（逗号分隔，任一命中即触发）</span>
          <input value={keysText} placeholder="学院, 上学, 课程" onChange={(e) => setKeysText(e.target.value)} />
        </label>
      )}
      {draft.mode === "regex" && (
        <label className="field">
          <span className="field-label">正则表达式（忽略大小写）</span>
          <input
            value={draft.pattern}
            placeholder="例如：(猫|布丁)"
            onChange={(e) => setDraft({ ...draft, pattern: e.target.value })}
          />
        </label>
      )}
      <label className="field">
        <span className="field-label">内容（注入提示词的正文）</span>
        <textarea
          rows={4}
          value={draft.content}
          placeholder="这段背景知识会在触发时告诉角色……"
          onChange={(e) => setDraft({ ...draft, content: e.target.value })}
        />
      </label>
      <div className="editor-actions">
        {validation && <p role="alert" className="field-hint">{validation}</p>}
        <button type="button" className="primary" onClick={save} disabled={!!validation}>
          保存条目
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          取消
        </button>
      </div>
    </div>
  );
}
