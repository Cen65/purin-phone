import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
interface State { sessions: Record<string,{active:boolean;scene:string}>; configure: (id:string,active:boolean,scene:string)=>void }
export const useOfflineStore=create<State>()(persist(set=>({sessions:{},configure:(id,active,scene)=>{if(!id||scene.length>1000)throw new Error("场景最多1000字");set(state=>({sessions:{...state.sessions,[id]:{active,scene:scene.trim()}}}));}}),{name:"purin.offline",version:1,storage:createJSONStorage(()=>safeLocalStorage)}));
