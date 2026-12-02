import { useEffect, useRef, useState } from "react";
import { useSocialStore, type SocialPlatform } from "../../state/socialStore";
import { useCharactersStore } from "../../state/charactersStore";
import { useSettingsStore } from "../../state/settingsStore";
import { generateSocial } from "../../ai/social";
import { saveImage } from "../../core/imageStore";
import { SocialImage } from "./SocialImage";
import { Icon } from "../../core/icons";

export function useCommunity(platform: SocialPlatform) {
  const store = useSocialStore();
  const characters = useCharactersStore(state=>state.characters);
  const nickname = useSettingsStore(state=>state.persona.nickname) || "我";
  const posts = store.posts.filter(post=>post.platform===platform && post.worldId==="daily" && post.branchId==="main" && post.at<=Date.now());
  const roots = posts.filter(post=>!post.parentId);
  const follows = store.following[platform] ?? [];
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const abort = useRef<AbortController|null>(null);
  useEffect(()=>()=>abort.current?.abort(),[]);
  async function generate(author: string,parent?: string) {
    if (busy) return false;
    const controller=new AbortController();abort.current=controller;setBusy(true);setError("");
    try {await generateSocial(platform,author,parent,controller.signal);return !controller.signal.aborted;}
    catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:"发布失败");return false;}
    finally{setBusy(false);}
  }
  return {platform,store,characters,nickname,posts,roots,follows,busy,error,setError,generate,stop:()=>abort.current?.abort(),
    name:(id:string)=>id==="me"?nickname:characters.find(role=>role.id===id)?.name??posts.find(post=>post.authorId===id)?.authorName??"已删除角色",
    avatar:(id:string)=>characters.find(role=>role.id===id)?.avatar??""};
}
export function CommunityComposer({model,onClose,label,parent}:{model:ReturnType<typeof useCommunity>;onClose:()=>void;label:string;parent?:string}) {
  const [text,setText]=useState("");const [imageId,setImageId]=useState<string>();const [uploading,setUploading]=useState(false);const [author,setAuthor]=useState("me");
  async function pick(file?:File){if(!file||uploading)return;setUploading(true);model.setError("");try{if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>2*1024*1024)throw new Error("请选择2MB内的PNG/JPEG/WebP/GIF图片");const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(file);});const id=await saveImage(data);if(!id)throw new Error("图片存储失败");setImageId(id);}catch(e){model.setError(e instanceof Error?e.message:"读取失败");}finally{setUploading(false);}}
  const target=model.platform;
  return <div className="community-composer" role="dialog" aria-modal="true" aria-label={`发布${label}`}><header><button disabled={model.busy} onClick={()=>{model.setError("");onClose();}}>取消</button><strong>{parent?"发表评论":`发布${label}`}</strong><button disabled={!text.trim()||uploading||model.busy} onClick={()=>{try{model.store.publish(target,"me",model.nickname,text,parent,imageId);onClose();}catch(e){model.setError(String(e));}}}>发布</button></header><div className="community-composer-body"><textarea aria-label="帖子正文" placeholder={parent?"说说你的想法…":target==="weibo"?"分享新鲜事…":"填写标题，下一行写下你的笔记…"} maxLength={1000} value={text} disabled={model.busy} onChange={e=>setText(e.target.value)}/>{!parent&&<label className="community-photo-picker"><Icon name="image" size={23}/>添加图片<input type="file" aria-label="社交配图" accept="image/png,image/jpeg,image/webp,image/gif" disabled={uploading||model.busy} onChange={event=>{void pick(event.target.files?.[0]);event.target.value="";}}/></label>}{uploading&&<p>正在读取图片…</p>}{imageId&&<><SocialImage id={imageId} alt="待发布配图"/><button onClick={()=>setImageId(undefined)}>移除图片</button></>}<details><summary>邀请角色{parent?"评论":"发布"}</summary><select aria-label="社交互动身份" disabled={model.busy} value={author} onChange={e=>setAuthor(e.target.value)}><option value="me">选择角色</option>{model.characters.map(role=><option key={role.id} value={role.id}>{role.name}</option>)}</select><button className="community-primary" disabled={model.busy||author==="me"} onClick={()=>void model.generate(author,parent).then(done=>{if(done)onClose();})}>让角色发{parent?"回复":"动态"}</button>{model.busy&&<button onClick={model.stop}>停止生成</button>}</details>{model.error&&<p role="alert">{model.error}<button disabled={model.busy||author==="me"} onClick={()=>void model.generate(author,parent).then(done=>{if(done)onClose();})}>重试</button></p>}</div></div>;
}
