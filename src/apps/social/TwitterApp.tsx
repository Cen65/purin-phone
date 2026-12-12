import "../../styles/twitter.css";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../../core/icons";
import { AvatarView } from "../../core/avatars";
import { useSocialStore, type SocialPost } from "../../state/socialStore";
import { useCharactersStore } from "../../state/charactersStore";
import { useSettingsStore } from "../../state/settingsStore";
import { usePhoneStore } from "../../state/phoneStore";
import { useStoryStore } from "../../state/storyStore";
import { StoryChannel, WorldModeSelector } from "../../phone/StoryChannel";
import { generateSocial } from "../../ai/social";
import { saveImage } from "../../core/imageStore";
import { SocialImage } from "./SocialImage";

type Tab = "home" | "search" | "saved" | "profile";
export default function TwitterApp() {
  const store = useSocialStore();
  const characters = useCharactersStore(state => state.characters);
  const persona = useSettingsStore(state => state.persona);
  const story = useStoryStore();
  const [tab, setTab] = useState<Tab>("home");
  const [following, setFollowing] = useState(false);
  const [profile, setProfile] = useState("me");
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<string>();
  const [compose, setCompose] = useState(false);
  const [replyTo, setReplyTo] = useState<string>();
  const [draft, setDraft] = useState("");
  const [photo, setPhoto] = useState<string>();
  const [role, setRole] = useState("");
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const posts = store.posts.filter(post => post.platform === "twitter" && post.worldId === "daily" && post.branchId === "main" && post.at <= Date.now());
  const followed = store.following.twitter ?? [];
  const name = (id: string) => id === "me" ? persona.nickname || "我" : characters.find(character => character.id === id)?.name ?? posts.find(post => post.authorId === id)?.authorName ?? "已删除角色";
  const avatar = (id: string) => characters.find(character => character.id === id)?.avatar ?? "";
  const handle = (id: string) => id === "me" ? "me" : `role_${id.slice(0, 6)}`;
  const roots = posts.filter(post => !post.parentId);
  const visible = detail ? posts.filter(post => post.id === detail || post.parentId === detail).sort((a,b) => a.at-b.at) : tab === "profile" ? posts.filter(post => post.authorId === profile) : tab === "saved" ? posts.filter(post => post.saved) : tab === "search" ? roots.filter(post => post.text.includes(query) || post.authorName.includes(query)) : roots.filter(post => !following || followed.includes(post.authorId) || post.reposts.some(id => followed.includes(id)));
  function navigate(next: Tab) { setTab(next); setDetail(undefined); setError(""); }
  function openProfile(id: string) { setProfile(id); navigate("profile"); }
  function write(parentId?: string) { setReplyTo(parentId); setCompose(true); setError(""); }
  async function upload(picked?: File) {
    if (!picked) return;
    setUploading(true);
    try {
      if (!/^image\/(png|jpeg|webp|gif)$/.test(picked.type) || picked.size > 2097152) throw new Error("选择2MB以内的图片");
      const data = await new Promise<string>((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(picked); });
      const id = await saveImage(data); if (!id) throw new Error("图片保存失败"); setPhoto(id);
    } catch (e) { setError(e instanceof Error ? e.message : "读取失败"); }
    finally { setUploading(false); }
  }
  async function generate() {
    if (!role || busy) return;
    const controller = new AbortController(); abort.current = controller; setBusy(true); setError("");
    try { await generateSocial("twitter",role,replyTo,controller.signal); if (!controller.signal.aborted) { setCompose(false); setReplyTo(undefined); } }
    catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "生成失败，请重试"); }
    finally { setBusy(false); }
  }
  function renderPost(post: SocialPost) {
    return <article className="x-post" key={post.id} data-post-id={post.id}>
      <button className="x-avatar" aria-label={`查看${post.authorName}主页`} onClick={() => openProfile(post.authorId)}><AvatarView avatar={avatar(post.authorId)} size={40}/></button>
      <div className="x-post-body"><div className="x-byline"><button onClick={() => openProfile(post.authorId)}><strong>{post.authorName}</strong></button><span>@{handle(post.authorId)}</span><span>· {new Date(post.at).toLocaleDateString("zh-CN",{month:"numeric",day:"numeric"})}</span><details className="x-post-menu"><summary aria-label={`更多操作${post.id}`}>•••</summary><button onClick={() => { if(confirm("删除帖子及其回复？")){store.remove(post.id);if(detail===post.id)setDetail(undefined);} }}>删除帖子</button></details></div>
      {post.parentId && <small>回复 @{handle(posts.find(item=>item.id===post.parentId)?.authorId ?? "me")}</small>}
      <button className="x-post-text" onClick={() => setDetail(post.id)}>{post.text}</button>
      {post.imageId && <SocialImage id={post.imageId} alt={post.text}/>}
      <div className="x-reactions"><button aria-label={`回复${post.id}`} onClick={() => write(post.id)}><Icon name="comment" size={17}/><span>{posts.filter(item=>item.parentId===post.id).length || ""}</span></button><button aria-label={`转发${post.id}`} aria-pressed={post.reposts.includes("me")} onClick={() => store.react(post.id,"me","reposts")}><Icon name="refresh" size={17}/><span>{post.reposts.length || ""}</span></button><button aria-label={`点赞${post.id}`} aria-pressed={post.likes.includes("me")} onClick={() => store.react(post.id,"me","likes")}><Icon name="heart" size={17}/><span>{post.likes.length || ""}</span></button><button aria-label={`收藏${post.id}`} aria-pressed={post.saved} onClick={() => store.save(post.id)}><Icon name="notes" size={17}/></button></div></div>
    </article>;
  }
  return <div className="x-app">
    <header className="x-header"><button aria-label="回到桌面" onClick={() => usePhoneStore.getState().goHome()}><Icon name="back" size={22}/></button><strong>{detail ? "帖子" : tab === "saved" ? "书签" : tab === "profile" ? name(profile) : "𝕏"}</strong><button aria-label="推特设置" onClick={() => setMenu(!menu)}><Icon name="settings" size={21}/></button></header>
    {tab === "home" && !detail && <nav className="x-feed-tabs"><button aria-pressed={!following} onClick={() => setFollowing(false)}>为你推荐</button><button aria-pressed={following} onClick={() => setFollowing(true)}>正在关注</button></nav>}
    <main key={[tab,profile,detail,following].join(":")} className="x-scroll">
      {menu && <section className="x-preferences"><WorldModeSelector/><label>角色互动<select aria-label="推特互动角色" value={role} onChange={event => setRole(event.target.value)}><option value="">选择角色</option>{characters.map(character=><option key={character.id} value={character.id}>{character.name}</option>)}</select></label><button className="x-pill" onClick={() => {write();setMenu(false);}}>让角色发动态</button></section>}
      {story.activeRunId ? <StoryChannel kind="post"/> : <>
      {detail && <button className="x-back" onClick={() => setDetail(undefined)}><Icon name="back" size={18}/>返回时间线</button>}
      {tab === "profile" && !detail && <section className="x-profile"><div className="x-cover"/><div className="x-profile-top"><AvatarView avatar={avatar(profile)} size={72}/>{profile!=="me"&&<button className="x-pill" onClick={() => store.follow("twitter",profile)}>{followed.includes(profile)?"正在关注":"关注"}</button>}</div><h2>{name(profile)}</h2><small>@{handle(profile)}</small><p>{characters.find(character=>character.id===profile)?.tagline || "把日常留在这里。"}</p><small>{profile==="me"?`${followed.length} 正在关注 · `:""}{posts.filter(post=>post.authorId===profile).length} 帖子</small><div className="x-profile-tab">帖子</div></section>}
      {tab === "search" && !detail && <section className="x-explore"><label className="x-search"><Icon name="search" size={19}/><input aria-label="搜索推特" placeholder="搜索帖子或角色" value={query} onChange={event=>setQuery(event.target.value)}/></label><h2>发现角色</h2>{characters.filter(character=>(character.name+character.tagline).includes(query)).map(character=><div className="x-person" key={character.id}><button onClick={()=>openProfile(character.id)}><AvatarView avatar={character.avatar} size={40}/><span><strong>{character.name}</strong><small>@{handle(character.id)}</small></span></button><button className="x-pill" aria-label={`关注${character.name}`} onClick={()=>store.follow("twitter",character.id)}>{followed.includes(character.id)?"已关注":"关注"}</button></div>)}</section>}
      {visible.length ? <section aria-label="推特时间线">{visible.map(renderPost)}</section> : <section className="x-empty"><h2>{tab==="saved"?"把喜欢的内容留住":tab==="search"?"暂无相关帖子":tab==="profile"?"还没有发帖":following?"看看谁在这里":"开启你的时间线"}</h2><p>{tab==="saved"?"点按帖子下方的书签，随时回来看看。":"关注喜欢的角色，或写下第一条帖子。"}</p><button className="x-pill" onClick={()=>tab==="saved"?navigate("home"):tab==="search"?write():navigate("search")}>{tab==="saved"?"浏览时间线":tab==="search"?"发布新帖":"发现角色"}</button></section>}
      </>}
    </main>
    {!story.activeRunId && <button className="x-fab" aria-label="撰写帖子" onClick={()=>write()}><Icon name="edit" size={25}/></button>}
    <nav className="x-bottom">{([['home','home','首页'],['search','search','搜索'],['saved','bookmark','书签'],['profile','contacts','我的']] as const).map(([id,icon,label])=><button key={id} aria-label={label} aria-current={tab===id?"page":undefined} onClick={()=>{if(id==="profile")setProfile("me");navigate(id);}}><Icon name={icon} size={24}/></button>)}</nav>
    {compose && <div className="x-compose" role="dialog" aria-modal="true" aria-label="撰写推特"><header><button disabled={busy||uploading} onClick={()=>setCompose(false)}>取消</button><button className="x-pill" disabled={busy||uploading||!draft.trim()} onClick={()=>{try{store.publish("twitter","me",name("me"),draft,replyTo,photo);setDraft("");setPhoto(undefined);setCompose(false);setReplyTo(undefined);setError("");}catch(e){setError(String(e));}}}>{replyTo?"回复":"发布"}</button></header><div className="x-compose-scroll">{replyTo&&<blockquote>{posts.find(post=>post.id===replyTo)?.text}</blockquote>}<div className="x-compose-body"><AvatarView avatar="" size={40}/><textarea autoFocus aria-label="帖子正文" placeholder={replyTo?"发布你的回复":"有什么新鲜事？"} maxLength={1000} value={draft} disabled={busy} onChange={event=>setDraft(event.target.value)}/></div>{photo&&<SocialImage id={photo} alt="待发布配图"/>}<div className="x-compose-tools"><button aria-label="添加推特图片" disabled={busy||uploading} onClick={()=>file.current?.click()}><Icon name="image" size={23}/></button><span>{draft.length}/1000</span><input hidden ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={event=>void upload(event.target.files?.[0])}/></div><details><summary>角色互动</summary><select aria-label="生成推特的角色" value={role} disabled={busy} onChange={event=>setRole(event.target.value)}><option value="">选择角色</option>{characters.map(character=><option key={character.id} value={character.id}>{character.name}</option>)}</select><button className="x-pill" disabled={!role||busy} onClick={()=>void generate()}>让角色发{replyTo?"回复":"动态"}</button>{busy&&<button onClick={()=>abort.current?.abort()}>停止生成</button>}</details>{error&&<p role="alert">{error}</p>}</div></div>}
  </div>;
}
