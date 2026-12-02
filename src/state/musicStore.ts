import { create } from "zustand";
import { persist,createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
export interface Track { id:string;name:string;url?:string;audioId?:string }
interface State { tracks:Track[];currentId:string;partnerId:string;add:(track:Omit<Track,"id">)=>void;remove:(id:string)=>void;select:(id:string)=>void;partner:(id:string)=>void }
export const useMusicStore=create<State>()(persist(set=>({tracks:[],currentId:"",partnerId:"",add:track=>{if(!track.name.trim()||track.name.length>100||(!track.audioId&&!track.url)||track.url&&!/^https:\/\//.test(track.url))throw new Error("需要名称与有效音频（链接仅支持 HTTPS）");const next={...track,id:uid()};set(state=>({tracks:[...state.tracks,next],currentId:state.currentId||next.id}));},remove:id=>set(state=>({tracks:state.tracks.filter(track=>track.id!==id),currentId:state.currentId===id?state.tracks.find(track=>track.id!==id)?.id??"":state.currentId})),select:currentId=>set({currentId}),partner:partnerId=>set({partnerId})}),{name:"purin.music",version:1,storage:createJSONStorage(()=>safeLocalStorage)}));
