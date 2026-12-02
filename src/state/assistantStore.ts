import { create } from "zustand";
import { persist,createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
interface State{enabled:boolean;characterId:string;x:number;y:number;todos:{id:string;text:string;done:boolean}[];configure:(enabled:boolean,characterId:string)=>void;move:(x:number,y:number)=>void;add:(text:string)=>void;toggle:(id:string)=>void;remove:(id:string)=>void}
export const useAssistantStore=create<State>()(persist(set=>({enabled:false,characterId:"",x:88,y:72,todos:[],configure:(enabled,characterId)=>set({enabled,characterId}),move:(x,y)=>{if(Number.isFinite(x)&&Number.isFinite(y))set({x:Math.min(94,Math.max(6,x)),y:Math.min(90,Math.max(10,y))});},add:text=>{if(!text.trim()||text.length>100)throw new Error("待办需要1–100字");set(state=>({todos:[...state.todos,{id:uid(),text:text.trim(),done:false}]}));},toggle:id=>set(state=>({todos:state.todos.map(item=>item.id===id?{...item,done:!item.done}:item)})),remove:id=>set(state=>({todos:state.todos.filter(item=>item.id!==id)}))}),{name:"purin.assistant",version:1,storage:createJSONStorage(()=>safeLocalStorage)}));
