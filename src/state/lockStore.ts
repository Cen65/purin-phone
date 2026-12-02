import { create } from "zustand";
import { persist,createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
async function digest(pin:string,salt:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+pin));return Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,"0")).join("");}
interface State{hash:string;salt:string;engaged:boolean;configure:(pin:string)=>Promise<void>;verify:(pin:string)=>Promise<boolean>;engage:()=>void;release:()=>void;reset:()=>void}
export const useLockStore=create<State>()(persist((set,get)=>({hash:"",salt:"",engaged:false,configure:async pin=>{if(!/^\d{4,8}$/.test(pin))throw new Error("虚拟口令需要4–8位数字");const salt=crypto.randomUUID();const hash=await digest(pin,salt);set({hash,salt});},verify:async pin=>!get().hash||await digest(pin,get().salt)===get().hash,engage:()=>set({engaged:true}),release:()=>set({engaged:false}),reset:()=>set({hash:"",salt:"",engaged:false})}),{name:"purin.virtual-lock",version:1,storage:createJSONStorage(()=>safeLocalStorage)}));
