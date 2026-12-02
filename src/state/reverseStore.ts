import { create } from "zustand";
import { persist,createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
export const SHARE_KINDS={chat:"我发给该角色的聊天",social:"我发布的社交内容",orders:"我的已确认虚拟订单",diary:"我的日记"};
export type ShareKind=keyof typeof SHARE_KINDS;
interface Grant { kinds:ShareKind[];epoch:number;result?:{text:string;sourceIds:string[]} }
interface State { grants:Record<string,Grant>;toggle:(key:string,kind:ShareKind)=>void;revoke:(key:string)=>void;saveResult:(key:string,epoch:number,text:string,sourceIds:string[])=>void }
export const useReverseStore=create<State>()(persist(set=>({grants:{},toggle:(key,kind)=>set(state=>{const old=state.grants[key]??{kinds:[],epoch:0};return{grants:{...state.grants,[key]:{epoch:old.epoch+1,kinds:old.kinds.includes(kind)?old.kinds.filter(item=>item!==kind):[...old.kinds,kind]}}};}),revoke:key=>set(state=>({grants:{...state.grants,[key]:{kinds:[],epoch:(state.grants[key]?.epoch??0)+1}}})),saveResult:(key,epoch,text,sourceIds)=>set(state=>{const grant=state.grants[key];return grant?.epoch===epoch&&grant.kinds.length?{grants:{...state.grants,[key]:{...grant,result:{text,sourceIds}}}}:state;})}),{name:"purin.reverse",version:1,storage:createJSONStorage(()=>safeLocalStorage)}));
