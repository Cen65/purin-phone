import { create } from "zustand";
import { persist,createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
import { useWorldEventsStore,type WorldScope } from "./worldEventsStore";
export interface Diary extends WorldScope { id:string;date:string;authorId:string;text:string;sourceIds:string[] }
interface State { entries:Diary[];save:(entry:Omit<Diary,"id">,id?:string)=>void;remove:(id:string)=>void }
export function diarySources(scope:WorldScope,date:string,authorId:string,through=Date.now()) { const end=Date.parse(date+"T23:59:59");return useWorldEventsStore.getState().read(scope,Math.min(end,through)).filter(event=>new Date(event.occurredAt).toLocaleDateString("en-CA")===new Date(date+"T12:00:00").toLocaleDateString("en-CA")&&(authorId==="me"||event.type==="social.post"||event.type==="story.step"||event.actorId===authorId||event.participantIds?.includes(authorId))); }
export const useDiaryStore=create<State>()(persist((set)=>({entries:[],save:(entry,id)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(entry.date)||!Number.isFinite(Date.parse(entry.date))||new Date(entry.date).toISOString().slice(0,10)!==entry.date||!entry.authorId||!entry.text.trim()||entry.text.length>5000)throw new Error("请填写有效日期、作者和1–5000字正文");const events=diarySources(entry,entry.date,entry.authorId,entry.worldId==="daily"?Date.now():Infinity);if(entry.sourceIds.some(source=>!events.some(event=>event.id===source)))throw new Error("部分来源已失效，请重新选择");set(state=>({entries:id?state.entries.map(item=>item.id===id?{...entry,id}:item):[...state.entries,{...entry,id:uid()}]}));},remove:id=>set(state=>({entries:state.entries.filter(entry=>entry.id!==id)}))}),{name:"purin.diary",version:1,storage:createJSONStorage(()=>safeLocalStorage)}));
