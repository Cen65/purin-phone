import { useRef, useState } from "react";
import type { AppProps } from "../types";
import { useMomentsStore, relativeTime, type Moment } from "../../state/momentsStore";
import { useCharactersStore } from "../../state/charactersStore";
import { useSettingsStore } from "../../state/settingsStore";
import { generateMoment } from "../../ai/creative";
import { usePhoneStore } from "../../state/phoneStore";
import { saveImage } from "../../core/imageStore";
import { Icon } from "../../core/icons";
import { AvatarView } from "../../core/avatars";
import { AsyncImage } from "../ui";
import "../../styles/moments-native.css";

export default function MomentsApp(_props: AppProps) {
 const moments=useMomentsStore(s=>s.moments);const characters=useCharactersStore(s=>s.characters);const name=useSettingsStore(s=>s.persona.nickname)||"我";
 const [generating,setGenerating]=useState(false);const [error,setError]=useState("");const [draft,setDraft]=useState("");const [composing,setComposing]=useState(false);const [mine,setMine]=useState(false);const [photoId,setPhotoId]=useState<string|null>(null);const fileRef=useRef<HTMLInputElement>(null);
 async function pickPhoto(file:File){setError("");if(!file.type.startsWith("image/")||file.size>8*1024*1024){setError("请选择 8MB 以内的图片");return;}try{const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(new Error("读取图片失败"));r.readAsDataURL(file);});const pic=new Image();pic.src=data;await pic.decode();const id=await saveImage(data);if(!id)throw new Error("图片保存失败");setPhotoId(id);}catch{setError("图片保存失败，请重新选择");}}
 async function randomPost(){if(generating||!characters.length)return;setMine(false);setGenerating(true);setError("");try{const pool=characters.filter(c=>!moments.some(m=>m.authorId===c.id));const list=pool.length?pool:characters;const result=await generateMoment(list[Math.floor(Math.random()*list.length)].id);if(!result)setError("角色未能发布动态，可以稍后再试");}finally{setGenerating(false);}}
 function closeCompose(){if((draft.trim()||photoId)&&!window.confirm("放弃这条动态？"))return;setDraft("");setPhotoId(null);setComposing(false);setError("");}
 function postMine(){if(!draft.trim()&&!photoId)return;useMomentsStore.getState().addMoment({authorId:"me",authorName:name,authorAvatar:"svg:bunny",text:draft.trim(),imageId:photoId??undefined});setDraft("");setPhotoId(null);setComposing(false);setError("");}
 return <div className="moments-native"><header className="moments-navigation"><button aria-label={composing?"取消发布":"返回桌面"} onClick={composing?closeCompose:()=>usePhoneStore.getState().goHome()}>{composing?"取消":<Icon name="back" size={23}/>}</button><h1>{composing?"发表动态":mine?"我的朋友圈":"朋友圈"}</h1>{composing?<button className="moment-publish" disabled={!draft.trim()&&!photoId} onClick={postMine}>发表</button>:<button aria-label="发动态" onClick={()=>{setComposing(true);setError("");}}><Icon name="image" size={22}/></button>}</header>{composing?<main className="moment-write"><textarea autoFocus maxLength={2000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="这一刻的想法……（可以带 #话题）"/><div className="moment-image-edit">{photoId?<><AsyncImage imageId={photoId} className="moment-write-photo" alt="待发配图"/><button aria-label="移除配图" onClick={()=>setPhotoId(null)}><Icon name="x"/></button></>:<button aria-label="配张图" onClick={()=>fileRef.current?.click()}><Icon name="plus" size={26}/><small>照片</small></button>}<input className="hidden-file" ref={fileRef} type="file" accept="image/*" aria-label="动态照片" onChange={e=>{const f=e.target.files?.[0];if(f)void pickPhoto(f);e.target.value="";}}/></div>{error&&<p role="alert">{error}</p>}<small className="moment-write-count">{draft.length}/2000</small></main>:<main className="moment-timeline"><section className="moment-cover"><svg aria-hidden="true" viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" className="lake"><circle cx="120" cy="75" r="31" fill="#fff7dd"/><path fill="#99acaa" d="M0 145 65 106 90 114 203 63 266 100 341 56 400 81V225H0Z"/><path fill="#688887" d="M0 133 53 122 174 166 288 130 400 105V225H0Z"/><path fill="#b8cdca" d="M0 163H400V225H0Z"/><path fill="#405f60" d="M0 145 133 170 0 186ZM400 119 231 177 400 199Z"/><path stroke="#fff9" d="M104 168h32m-29 5h21m-40 8h68m-60 8h47m-25 9h25"/></svg><button className="moment-profile" aria-label="查看我的朋友圈" onClick={()=>setMine(!mine)}><strong>{name}</strong><AvatarView className="avatar" avatar="svg:bunny" size={62}/></button></section><div className="moment-filter"><button aria-pressed={!mine} onClick={()=>setMine(false)}>朋友动态</button><button aria-pressed={mine} onClick={()=>setMine(true)}>我的动态</button><button disabled={generating||!characters.length} onClick={()=>void randomPost()}>{generating?"正在发布…":"谁发一条"}</button></div>{error&&<p className="moment-status" role="alert">{error}</p>}<ul className="moments-list">{moments.filter(m=>!mine||m.authorId==="me").map(m=><MomentCard key={m.id} moment={m}/>)}</ul>{!moments.some(m=>!mine||m.authorId==="me")&&<div className="moment-empty"><Icon name="image" size={26}/><p>把生活，留在这里。</p><small>分享一个念头，或一张照片</small></div>}</main>}</div>;
}

function MomentCard({ moment }: { moment: Moment }) {
  const toggleLike = useMomentsStore((s) => s.toggleLike);
  const addComment = useMomentsStore((s) => s.addComment);
  const removeMoment = useMomentsStore((s) => s.removeMoment);
  const [draft, setDraft] = useState("");
  const [commenting, setCommenting] = useState(false);
  const liked = moment.likes.includes("me");

  return (
    <li className="moment-card">
      <div className="moment-head">
        <AvatarView avatar={moment.authorAvatar} size={42} className="avatar small" />
        <span className="moment-author">{moment.authorName}</span>
        <span className="moment-time">{relativeTime(moment.createdAt)}</span>
        {moment.authorId === "me" && (
          <button
            type="button"
            className="icon-btn moment-delete"
            aria-label="删除动态"
            onClick={() => {
              if (window.confirm("删除这条动态？")) removeMoment(moment.id);
            }}
          >
            <Icon name="x" size={14} />
          </button>
        )}
      </div>
      <p className="moment-text">
        {moment.text.split(/(#[^\s#]{1,24})/g).map((part, index) =>
          part.startsWith("#") ? (
            <span key={index} className="moment-tag">
              {part}
            </span>
          ) : (
            part
          ),
        )}
      </p>
      {moment.imageId && <AsyncImage imageId={moment.imageId} className="moment-photo" alt="动态配图" />}
      <div className="moment-foot">
        <button type="button" aria-label={liked ? "取消点赞" : "点赞"} aria-pressed={liked} className={`moment-like ${liked ? "moment-like-on" : ""}`} onClick={() => toggleLike(moment.id, "me")}>
          <Icon name="heart" size={18} style={liked ? { fill: "currentColor" } : undefined} />{" "}
          {moment.likes.length > 0 ? moment.likes.length : ""}
        </button>
        <button className="moment-comment-count" aria-label="写评论" onClick={() => setCommenting(!commenting)}>
          <Icon name="comment" size={18} /> {moment.comments.length || ""}
        </button>
      </div>
      {moment.comments.length > 0 && (
        <ul className="moment-comments">
          {moment.comments.map((comment) => (
            <li key={comment.id}>
              <span className="moment-comment-author">{comment.authorName}</span>：{comment.content}
            </li>
          ))}
        </ul>
      )}
      {commenting && <div className="moment-comment-row">
        <input
          value={draft}
          placeholder="评论一句…"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (!e.nativeEvent.isComposing && e.key === "Enter" && draft.trim()) {
              addComment(moment.id, useSettingsStore.getState().persona.nickname || "我", draft.trim()); setCommenting(false);
              setDraft("");
            }
          }}
        />
        <button
          type="button"
          className="secondary"
          disabled={!draft.trim()}
          onClick={() => {
            addComment(moment.id, useSettingsStore.getState().persona.nickname || "我", draft.trim()); setCommenting(false);
            setDraft("");
          }}
        >
          评论
        </button>
      </div>}
    </li>
  );
}
