import { Icon } from "../../core/icons";
import { usePhoneStore } from "../../state/phoneStore";
import "../../styles/money.css";
import "../../styles/anniversary.css";
import { useState } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../../core/storage";
import { uid } from "../../core/id";
import { useCharactersStore } from "../../state/charactersStore";
import type { AppProps } from "../types";

/** 纪念日 App：记录「在一起」这类开始的日子，看第 N 天、下一个周年还有多远。 */

export interface AnniversaryItem {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  characterId?: string;
}

interface AnniversaryState {
  items: AnniversaryItem[];
  addItem: (item: Omit<AnniversaryItem, "id">, id?: string) => void;
  removeItem: (id: string) => void;
}

export const useAnniversaryStore = create<AnniversaryState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item, id) => { if (!item.title.trim() || item.title.length > 24 || !/^\d{4}-\d{2}-\d{2}$/.test(item.date) || !Number.isFinite(Date.parse(item.date)) || new Date(item.date).toISOString().slice(0,10)!==item.date) throw new Error("请填写名称和有效日期"); set(state => ({items:id?state.items.map(entry=>entry.id===id?{...item,id}:entry):[...state.items,{...item,id:uid()}]})); },
      removeItem: (id) => set((state) => ({ items: state.items.filter((x) => x.id !== id) })),
    }),
    { name: "purin.app.anniversary", version: 1, storage: createJSONStorage(() => safeLocalStorage) },
  ),
);

const DAY_MS = 24 * 60 * 60 * 1000;

/** 从 date 到 now（含当天）经过了几天：同日=第 1 天 */
export function daysSince(date: string, now: number): number {
  const start = new Date(`${date}T00:00:00`).getTime();
  if (Number.isNaN(start)) return 0;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Math.floor((today.getTime() - start) / DAY_MS) + 1;
}

/** 下一个周年（date 在今年/明年的年度重复日）还有几天：当天=0 */
export function daysToNextAnniversary(date: string, now: number): number {
  const start = new Date(`${date}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 0;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  let next = new Date(today.getFullYear(), start.getMonth(), start.getDate());
  if (next.getTime() < today.getTime()) {
    next = new Date(today.getFullYear() + 1, start.getMonth(), start.getDate());
  }
  return Math.round((next.getTime() - today.getTime()) / DAY_MS);
}

export default function AnniversaryApp(_props: AppProps) {
  const items=useAnniversaryStore(state=>state.items);const characters=useCharactersStore(state=>state.characters);const [selected,select]=useState<string>();const [compose,setCompose]=useState(false);const [editing,setEditing]=useState<string>();const [title,setTitle]=useState("");const [date,setDate]=useState("");const [characterId,setCharacterId]=useState("");const [query,setQuery]=useState("");const [error,setError]=useState("");
  const nameOf=(id?:string)=>characters.find(role=>role.id===id)?.name;const detail=items.find(item=>item.id===selected);const visible=items.filter(item=>(item.title+(nameOf(item.characterId)??"")).includes(query));
  function start(item?:AnniversaryItem){setEditing(item?.id);setTitle(item?.title??"");setDate(item?.date??"");setCharacterId(item?.characterId??"");setError("");setCompose(true);}
  return <div className="money-app anniversary-app"><header className="money-nav"><button aria-label={detail?"返回纪念日列表":"返回桌面"} onClick={()=>detail?select(undefined):usePhoneStore.getState().goHome()}><Icon name="back" size={22}/></button><strong>{detail?"纪念日":"重要的日子"}</strong><button aria-label="添加纪念日" onClick={()=>start()}><Icon name="plus" size={24}/></button></header><main key={[selected].join(":")} className="money-scroll">{detail?<section className="anniversary-reading"><Icon name="heart" size={38}/><h1>{detail.title}</h1><p>{daysSince(detail.date,Date.now())>0?"已经一起走过":"距离这一天还有"}</p><strong>{daysSince(detail.date,Date.now())>0?daysSince(detail.date,Date.now()):1-daysSince(detail.date,Date.now())}<small>天</small></strong><span>{detail.date}{nameOf(detail.characterId)?` · 和${nameOf(detail.characterId)}`:""}</span>{daysSince(detail.date,Date.now())>0&&<div>下一个周年还有 <b>{daysToNextAnniversary(detail.date,Date.now())}</b> 天</div>}<button className="money-primary" onClick={()=>start(detail)}>编辑纪念日</button><button className="money-danger" onClick={()=>{if(confirm("删除这个纪念日？")){useAnniversaryStore.getState().removeItem(detail.id);select(undefined);}}}>删除纪念日</button></section>:<><h1 className="anniversary-heading">值得记住的每一天</h1><label className="anniversary-search"><Icon name="search" size={17}/><input aria-label="搜索纪念日" placeholder="搜索" value={query} onChange={e=>setQuery(e.target.value)}/></label>{visible.length?<div className="anniversary-cards">{visible.map(item=>{const days=daysSince(item.date,Date.now());return <button key={item.id} onClick={()=>select(item.id)}><span><b>{item.title}</b><small>{item.date}{nameOf(item.characterId)?` · ${nameOf(item.characterId)}`:""}</small></span><div><strong>{days>0?days:1-days}</strong><small>{days>0?"天 · 已相伴":"天 · 倒计时"}</small></div></button>;})}</div>:<section className="money-empty"><Icon name="heart" size={40}/><h2>{query?"没有找到纪念日":"还没有纪念日"}</h2><p>记下一个开始，让时间慢慢有了意义。</p></section>}</>}</main>{compose&&<div className="money-sheet" role="dialog" aria-modal="true" aria-label="编辑纪念日"><header><button onClick={()=>setCompose(false)}>取消</button><strong>{editing?"编辑纪念日":"新的纪念日"}</strong><span/></header><div className="money-sheet-body"><label className="field">名称<input aria-label="纪念日名称" placeholder="在一起" maxLength={24} value={title} onChange={e=>setTitle(e.target.value)}/></label><label className="field">开始日期<input aria-label="纪念日日期" type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label className="field">和谁（可选）<select aria-label="纪念日角色" value={characterId} onChange={e=>setCharacterId(e.target.value)}><option value="">独属于我的日子</option>{characters.map(role=><option key={role.id} value={role.id}>{role.name}</option>)}</select></label>{error&&<p className="money-error" role="alert">{error}</p>}<button className="money-primary" disabled={!title.trim()||!date} onClick={()=>{try{useAnniversaryStore.getState().addItem({title:title.trim(),date,characterId:characterId||undefined},editing);setCompose(false);select(undefined);}catch(e){setError(e instanceof Error?e.message:"保存失败");}}}>记住这一天</button></div></div>}</div>;
}
