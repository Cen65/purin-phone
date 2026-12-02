import { useState } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../../core/storage";
import { uid } from "../../core/id";
import type { AppProps } from "../types";
import { Icon } from "../../core/icons";
import { usePhoneStore } from "../../state/phoneStore";
import "../../styles/notes.css";
import type { Note as NoteModel } from "../../types";

/**
 * 便签 App：演示“最薄”的一个 App 长什么样。
 * 它自带一个局部持久化 store，不依赖 AI、不依赖其他 App ——
 * 复制这个文件改一改，就是你的下一个新 App。
 */
interface NotesState {
  notes: NoteModel[];
  upsertNote: (note: Partial<NoteModel> & Pick<NoteModel, "title" | "body">) => void;
  removeNote: (id: string) => void;
}

const useNotesStore = create<NotesState>()(
  persist(
    (set) => ({
      notes: [],
      upsertNote: (input) =>
        set((state) => {
          if (input.id) {
            return {
              notes: state.notes.map((note) =>
                note.id === input.id ? { ...note, ...input, updatedAt: Date.now() } : note,
              ),
            };
          }
          const note: NoteModel = { id: uid(), title: input.title, body: input.body, updatedAt: Date.now() };
          return { notes: [note, ...state.notes] };
        }),
      removeNote: (id) => set((state) => ({ notes: state.notes.filter((note) => note.id !== id) })),
    }),
    {
      name: "purin.notes",
      version: 1,
      storage: createJSONStorage(() => safeLocalStorage),
    },
  ),
);

export default function NotesApp(_props: AppProps) {
  const notes=useNotesStore(state=>state.notes);const [editing,setEditing]=useState<NoteModel|"new"|null>(null);const [query,setQuery]=useState("");
  const visible=[...notes].filter(note=>(note.title+note.body).toLowerCase().includes(query.toLowerCase())).sort((a,b)=>b.updatedAt-a.updatedAt);
  if(editing)return <NoteEditor key={editing==="new"?"new":editing.id} initial={editing==="new"?null:editing} onSave={(title,body)=>{useNotesStore.getState().upsertNote(editing==="new"?{title,body}:{...editing,title,body});setEditing(null);}} onCancel={()=>setEditing(null)} onDelete={()=>{if(editing!=="new"&&confirm("删除这条便签？")){useNotesStore.getState().removeNote(editing.id);setEditing(null);}}}/>;
  return <div className="notes-app"><header className="notes-navigation"><button aria-label="返回桌面" onClick={()=>usePhoneStore.getState().goHome()}><Icon name="back" size={22}/>桌面</button></header><main className="notes-scroll"><h1>备忘录</h1><label className="notes-search"><Icon name="search" size={17}/><input aria-label="搜索便签" placeholder="搜索" value={query} onChange={e=>setQuery(e.target.value)}/></label><h2>所有备忘录</h2>{visible.length?<section className="notes-native-list">{visible.map(note=><button key={note.id} onClick={()=>setEditing(note)}><strong>{note.title||note.body.split('\n')[0]||"新备忘录"}</strong><p><small>{new Date(note.updatedAt).toLocaleDateString("zh-CN",{month:"numeric",day:"numeric"})}</small><span>{note.body||"暂无其他内容"}</span></p></button>)}</section>:<div className="notes-empty"><Icon name="notes" size={38}/><p>{query?"没有找到便签":"还没有便签，写一条试试"}</p></div>}</main><footer className="notes-bottom"><span/ ><small>{notes.length} 个备忘录</small><button aria-label="新便签" onClick={()=>setEditing("new")}><Icon name="edit" size={24}/></button></footer></div>;
}
function NoteEditor({initial,onSave,onCancel,onDelete}:{initial:NoteModel|null;onSave:(title:string,body:string)=>void;onCancel:()=>void;onDelete:()=>void}) {
  const [title,setTitle]=useState(initial?.title??"");const [body,setBody]=useState(initial?.body??"");const changed=title!==(initial?.title??"")||body!==(initial?.body??"");
  return <div className="notes-app notes-edit"><header className="notes-navigation"><button onClick={()=>{if(!changed||confirm("丢弃未保存的修改？"))onCancel();}}><Icon name="back" size={22}/>便签</button><button disabled={!title.trim()&&!body.trim()} onClick={()=>onSave(title.trim(),body.trim())}>保存</button></header><main className="notes-writing"><small>{new Date(initial?.updatedAt??Date.now()).toLocaleString("zh-CN")}</small><input aria-label="便签标题" placeholder="标题" maxLength={200} value={title} onChange={e=>setTitle(e.target.value)}/><textarea aria-label="便签内容" placeholder="写点什么…" maxLength={20000} value={body} onChange={e=>setBody(e.target.value)}/></main><footer className="notes-bottom">{initial?<button aria-label="删除便签" onClick={onDelete}><Icon name="trash" size={23}/></button>:<span/>}<small>{body.length} 字</small><span/></footer></div>;
}
