import { useEffect, useRef, useState } from "react";
import { useSocialStore, type SocialPost } from "../../state/socialStore";
import { useCharactersStore } from "../../state/charactersStore";
import { useSettingsStore } from "../../state/settingsStore";
import { usePhoneStore } from "../../state/phoneStore";
import { generateSocial } from "../../ai/social";
import { saveImage } from "../../core/imageStore";
import { AvatarView } from "../../core/avatars";
import { Icon } from "../../core/icons";
import { SocialImage } from "./SocialImage";
import "../../styles/instagram.css";

type Tab = "home" | "search" | "saved" | "profile";
export default function InstagramApp() {
  const store = useSocialStore();
  const characters = useCharactersStore(state => state.characters);
  const nickname = useSettingsStore(state => state.persona.nickname) || "我";
  const [tab, setTab] = useState<Tab>("home");
  const [profile, setProfile] = useState("me");
  const [query, search] = useState("");
  const [following, showFollowing] = useState(false);
  const [detail, setDetail] = useState<string>();
  const [compose, showCompose] = useState(false);
  const [draft, setDraft] = useState("");
  const [imageId, setImageId] = useState<string>();
  const [reply, setReply] = useState("");
  const [author, setAuthor] = useState("me");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);
  const scroller = useRef<HTMLElement>(null);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { scroller.current?.scrollTo(0, 0); }, [tab, detail, profile]);
  const posts = store.posts.filter(post => post.platform === "instagram" && post.worldId === "daily" && post.branchId === "main" && post.at <= Date.now());
  const follows = store.following.instagram ?? [];
  const roots = posts.filter(post => !post.parentId);
  const selected = posts.find(post => post.id === detail);
  const name = (id: string) => id === "me" ? nickname : characters.find(item => item.id === id)?.name ?? posts.find(item => item.authorId === id)?.authorName ?? "已删除角色";
  const avatar = (id: string) => characters.find(item => item.id === id)?.avatar ?? "";
  const visible = roots.filter(post => (tab !== "profile" || post.authorId === profile) && (tab !== "saved" || post.saved) && (tab !== "home" || !following || follows.includes(post.authorId)) && (tab !== "search" || (post.text + name(post.authorId)).toLowerCase().includes(query.toLowerCase())));
  function navigate(next: Tab) { setTab(next); setDetail(undefined); setError(""); if (next === "profile") setProfile("me"); }
  function openProfile(id: string) { setProfile(id); setTab("profile"); setDetail(undefined); }
  async function pick(file?: File) {
    if (!file || busy || uploading) return;
    setUploading(true); setError("");
    try {
      if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 2 * 1024 * 1024) throw new Error("请选择 2MB 内的 PNG/JPEG/WebP/GIF 图片");
      const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); });
      const id = await saveImage(data); if (!id) throw new Error("图片保存失败，请重试"); setImageId(id);
    } catch (e) { setError(e instanceof Error ? e.message : "读取失败"); }
    finally { setUploading(false); }
  }
  async function generate(parentId?: string) {
    if (busy || author === "me") return;
    const controller = new AbortController(); abort.current = controller; setBusy(true); setError("");
    try { await generateSocial("instagram", author, parentId, controller.signal); if (!controller.signal.aborted) showCompose(false); }
    catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "发布失败"); }
    finally { setBusy(false); }
  }
  function publish() {
    try { store.publish("instagram", "me", nickname, draft, undefined, imageId); setDraft(""); setImageId(undefined); showCompose(false); navigate("home"); }
    catch (e) { setError(String(e)); }
  }
  function card(post: SocialPost) {
    return <article className="ig-post" data-post-id={post.id} key={post.id}>
      <header><button className="ig-author" onClick={() => openProfile(post.authorId)}><AvatarView avatar={avatar(post.authorId)} size={30}/><strong>{name(post.authorId)}</strong></button><details><summary aria-label={`帖子操作${post.id}`}>•••</summary><button onClick={() => { if (confirm("删除这条动态及其评论？")) { store.remove(post.id); if (detail === post.id) setDetail(undefined); } }}>删除动态</button></details></header>
      <button className={`ig-media ${post.imageId ? "" : "ig-text-media"}`} aria-label={`查看图文${post.text}`} onClick={() => setDetail(post.id)}>{post.imageId ? <SocialImage id={post.imageId} alt={post.text}/> : <span>{post.text}</span>}</button>
      <div className="ig-reactions"><button aria-label={`点赞${post.id}`} aria-pressed={post.likes.includes("me")} onClick={() => store.react(post.id,"me","likes")}><Icon name="heart" size={25}/></button><button aria-label={`评论${post.id}`} onClick={() => setDetail(post.id)}><Icon name="comment" size={24}/></button><button aria-label={`转发${post.id}`} aria-pressed={post.reposts.includes("me")} onClick={() => store.react(post.id,"me","reposts")}><Icon name="send" size={24}/></button><span/><button aria-label={`收藏${post.id}`} aria-pressed={post.saved} onClick={() => store.save(post.id)}><Icon name="bookmark" size={24}/></button></div>
      <div className="ig-caption"><strong>{post.likes.length} 次赞</strong><p><button onClick={() => openProfile(post.authorId)}><b>{name(post.authorId)}</b></button> {post.text}</p><button className="ig-comment-link" onClick={() => setDetail(post.id)}>查看全部 {posts.filter(item => item.parentId === post.id).length} 条评论</button><small>{new Date(post.at).toLocaleDateString("zh-CN", {month:"long",day:"numeric"})}</small></div>
    </article>;
  }
  return <div className="ig-app">
    <header className="ig-header">{selected ? <><button aria-label="返回图文列表" onClick={()=>setDetail(undefined)}><Icon name="back" size={23}/></button><strong>帖子</strong><span/></> : <><button className="ig-logo" onClick={()=>navigate("home")}>Instagram</button><button aria-label="Instagram收藏" onClick={()=>navigate("saved")}><Icon name="heart" size={25}/></button><button aria-label="打开聊天" onClick={()=>usePhoneStore.getState().openApp("chat")}><Icon name="send" size={25}/></button></>}</header>
    <main className="ig-content" ref={scroller}>
      {!selected && tab === "home" && <><div className="ig-feed-tabs"><button aria-pressed={!following} onClick={()=>showFollowing(false)}>为你推荐</button><button aria-pressed={following} onClick={()=>showFollowing(true)}>已关注</button></div><div className="ig-people" aria-label="角色主页">{characters.map(role=><button key={role.id} onClick={()=>openProfile(role.id)}><AvatarView avatar={role.avatar} size={52}/><span>{role.name}</span></button>)}</div></>}
      {!selected && tab === "search" && <><label className="ig-search"><Icon name="search" size={18}/><input aria-label="搜索Instagram" placeholder="搜索" value={query} onChange={event=>search(event.target.value)}/></label><section className="ig-discover"><h2>发现用户</h2>{characters.filter(role=>(role.name+role.tagline).includes(query)).map(role=><div key={role.id}><button className="ig-author" onClick={()=>openProfile(role.id)}><AvatarView avatar={role.avatar} size={40}/><span><b>{role.name}</b><small>{role.tagline}</small></span></button><button className="ig-follow" aria-label={`关注${role.name}`} aria-pressed={follows.includes(role.id)} onClick={()=>store.follow("instagram",role.id)}>{follows.includes(role.id)?"已关注":"关注"}</button></div>)}</section></>}
      {!selected && tab === "profile" && <section className="ig-profile"><h2>{name(profile)}</h2><div className="ig-profile-stats"><AvatarView avatar={avatar(profile)} size={76}/><span><b>{roots.filter(post=>post.authorId===profile).length}</b>帖子</span>{profile==="me"&&<span><b>{follows.length}</b>关注</span>}</div><b>{name(profile)}</b><p>{characters.find(role=>role.id===profile)?.tagline || "记录生活中的小事。"}</p>{profile!=="me" ? <button className="ig-follow" onClick={()=>store.follow("instagram",profile)}>{follows.includes(profile)?"取消关注":"关注"}</button> : <button className="ig-profile-saved" onClick={()=>navigate("saved")}>已收藏</button>}<div className="ig-grid-heading">▦</div></section>}
      {!selected && tab === "saved" && <h2 className="ig-section-title">已收藏</h2>}
      {selected ? <>{card(selected)}<section className="ig-comments"><h2>评论</h2>{posts.filter(post=>post.parentId===selected.id).sort((a,b)=>a.at-b.at).map(post=><div key={post.id}><AvatarView avatar={avatar(post.authorId)} size={28}/><p><b>{name(post.authorId)}</b> {post.text}</p><button aria-label={`删除评论${post.id}`} onClick={()=>{if(confirm("删除这条评论？"))store.remove(post.id);}}><Icon name="trash" size={14}/></button></div>)}{!posts.some(post=>post.parentId===selected.id)&&<p className="ig-muted">还没有评论，来聊聊吧。</p>}<details className="ig-role-generator"><summary>邀请角色评论</summary><select aria-label="评论角色" value={author} disabled={busy} onChange={event=>setAuthor(event.target.value)}><option value="me">选择角色</option>{characters.map(role=><option key={role.id} value={role.id}>{role.name}</option>)}</select><button className="ig-follow" disabled={busy||author==="me"} onClick={()=>void generate(selected.id)}>让角色评论</button>{busy&&<button onClick={()=>abort.current?.abort()}>停止生成</button>}</details></section></> : visible.length ? tab === "home" ? visible.map(card) : <div className="ig-grid">{visible.map(post=><button aria-label={`查看图文${post.text}`} key={post.id} onClick={()=>setDetail(post.id)}>{post.imageId ? <SocialImage id={post.imageId} alt={post.text}/> : <span>{post.text}</span>}</button>)}</div> : <section className="ig-empty"><Icon name={tab==="search"?"search":"image"} size={42}/><h2>{tab==="saved"?"收藏你喜欢的瞬间":query?"没有找到相关帖子":"分享你的第一个瞬间"}</h2><p>{query?"换个关键词试试。":"照片、文字，还有值得记住的日常。"}</p>{!query&&tab!=="saved"&&<button onClick={()=>showCompose(true)}>创建帖子</button>}</section>}
    </main>
    {selected ? <form className="ig-reply" onSubmit={event=>{event.preventDefault();try{store.publish("instagram","me",nickname,reply,selected.id);setReply("");setError("");requestAnimationFrame(()=>scroller.current?.scrollTo(0,scroller.current.scrollHeight));}catch(e){setError(String(e));}}}><input aria-label="评论正文" placeholder="添加评论…" value={reply} maxLength={1000} onChange={event=>setReply(event.target.value)}/><button disabled={!reply.trim()}>发布</button></form> : <nav className="ig-nav">{([['home','home','首页'],['search','search','发现'],['compose','plus','新建帖子'],['saved','bookmark','收藏'],['profile','contacts','我的主页']] as const).map(([id,icon,label])=><button key={id} aria-label={label} aria-current={tab===id?"page":undefined} onClick={()=>id==="compose"?(setError(""),showCompose(true)):navigate(id)}><Icon name={icon} size={25}/></button>)}</nav>}
    {error && !compose && <div className="ig-error" role="alert">{error}</div>}
    {compose&&<div className="ig-composer" role="dialog" aria-modal="true" aria-label="新建Instagram帖子"><header><button disabled={busy} onClick={()=>{showCompose(false);setError("");}}>取消</button><strong>新建帖子</strong><button disabled={busy||uploading||!draft.trim()} onClick={publish}>分享</button></header><div className="ig-composer-body"><label className="ig-upload"><Icon name="image" size={25}/>添加照片<input type="file" aria-label="社交配图" accept="image/png,image/jpeg,image/webp,image/gif" disabled={busy||uploading} onChange={event=>{void pick(event.target.files?.[0]);event.target.value="";}}/></label>{uploading&&<p>正在读取图片…</p>}{imageId&&<><SocialImage id={imageId} alt="待发布配图"/><button className="ig-comment-link" onClick={()=>setImageId(undefined)}>移除配图</button></>}<textarea aria-label="帖子正文" placeholder="写下说明…" maxLength={1000} value={draft} disabled={busy} onChange={event=>setDraft(event.target.value)}/><details className="ig-role-generator"><summary>邀请角色发布</summary><label>角色<select aria-label="社交互动身份" value={author} disabled={busy} onChange={event=>setAuthor(event.target.value)}><option value="me">选择角色</option>{characters.map(role=><option key={role.id} value={role.id}>{role.name}</option>)}</select></label><button className="ig-follow" disabled={busy||author==="me"} onClick={()=>void generate()}>让角色发动态</button>{busy&&<button onClick={()=>abort.current?.abort()}>停止生成</button>}</details>{error&&<p className="ig-error" role="alert">{error}<button disabled={busy||author==="me"} onClick={()=>void generate()}>重试</button></p>}</div></div>}
  </div>;
}
