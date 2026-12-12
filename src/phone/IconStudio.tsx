import {useRef,useState} from "react";
import {getApps} from "../apps/registry";
import {AppTileIcon,Icon} from "../core/icons";
import {useBeautyStore} from "../state/beautyStore";
import type {BeautyPack} from "../core/beauty-pack";

export function IconStudio({close}:{close:()=>void}){
 const saved=useBeautyStore(s=>s.active);
 const [pack,setPack]=useState<BeautyPack>(saved??{type:"purin.beauty",version:1,name:"我的桌面",colors:{},icons:{},iconRadius:17,cardRadius:28});
 const [id,select]=useState("chat");
 const [error,report]=useState("");
 const [busy,setBusy]=useState(false);
 const input=useRef<HTMLInputElement>(null);
 const apps=getApps();
 const app=apps.find(a=>a.id===id)??apps[0];
 async function upload(file:File){
   if(!/^image\/(png|jpeg|gif|webp)$/.test(file.type)||file.size>8*1024*1024){report("请选择 8 MB 以内的 PNG、JPG、GIF 或 WebP 图片");return;}
   setBusy(true);report("");
   try{
     const bitmap=await createImageBitmap(file);
     const edge=Math.min(bitmap.width,bitmap.height);
     const canvas=document.createElement("canvas");canvas.width=canvas.height=180;
     canvas.getContext("2d")!.drawImage(bitmap,(bitmap.width-edge)/2,(bitmap.height-edge)/2,edge,edge,0,0,180,180);
     bitmap.close();
     const data=canvas.toDataURL("image/png");
     setPack(old=>({...old,icons:{...old.icons,[app.id]:data}}));
   }catch{report("图片无法打开，请重新选择")}finally{setBusy(false)}
 }
 function save(){
   try{useBeautyStore.getState().apply(pack,true);close()}catch(e){report(e instanceof Error?e.message:"保存失败")}
 }
 return <section className="icon-studio desktop-library" aria-label="图标样式">
   <header><button onClick={close}>取消</button><strong>图标样式</strong><button disabled={busy} onClick={save}>保存</button></header>
   <div className="studio-modes">{(["gel","mist","ink"] as const).map((style,i)=><button key={style} aria-pressed={(pack.iconStyle??"gel")===style} onClick={()=>setPack({...pack,iconStyle:style})}><AppTileIcon appId="chat" emoji="" size={48} preview={{...pack,icons:{},iconStyle:style}}/>{["果冻","雾面","月白"][i]}</button>)}</div>
   <div className="studio-grid">{apps.map(item=><button key={item.id} aria-label={"选择"+item.name+"图标"} aria-pressed={app.id===item.id} onClick={()=>select(item.id)}><AppTileIcon appId={item.id} emoji={item.icon} size={48} preview={pack}/><span>{item.name}</span></button>)}</div>
   <footer><input hidden type="file" ref={input} aria-label="上传桌面图标" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);e.target.value=""}}/>
   <button disabled={busy} onClick={()=>input.current?.click()}><Icon name="image" size={18}/>替换{app.name}图标</button>
   <button disabled={!pack.icons[app.id]||busy} onClick={()=>{const icons={...pack.icons};delete icons[app.id];setPack({...pack,icons});report("")}}>恢复默认</button>
   {error&&<p role="alert">{error}</p>}</footer>
 </section>
}
