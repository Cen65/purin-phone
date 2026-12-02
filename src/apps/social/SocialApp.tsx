import { WorldModeSelector, StoryChannel } from "../../phone/StoryChannel";
import { useStoryStore } from "../../state/storyStore";
import { useEffect, useRef, useState } from "react";
import { useSocialStore, type SocialPlatform, type SocialPost } from "../../state/socialStore";
import { useCharactersStore } from "../../state/charactersStore";
import { generateSocial } from "../../ai/social";
import { saveImage } from "../../core/imageStore";
import { SocialImage } from "./SocialImage";

function DailySocialApp({ platform: override, appId }: { platform?: SocialPlatform; appId?: string }) {
  const platform: SocialPlatform = override ?? (appId === "instagram" ? "instagram" : appId === "weibo" ? "weibo" : appId === "xiaohongshu" ? "xiaohongshu" : "twitter");
  const gallery = platform === "instagram" || platform === "xiaohongshu";
  const photos = gallery || platform === "weibo";
  const social = useSocialStore(); const characters = useCharactersStore(state => state.characters);
  const [draft, setDraft] = useState(""); const [query, setQuery] = useState(""); const [author, setAuthor] = useState("me");
  const [profile, setProfile] = useState<string | null>(null); const [tab, setTab] = useState("all");
  const [parent, setParent] = useState<string | undefined>(); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [imageId, setImageId] = useState<string>(); const [detail, setDetail] = useState<string>();
  useEffect(() => setDetail(undefined), [profile, tab, query]);
  const abort = useRef<AbortController | null>(null); useEffect(() => () => abort.current?.abort(), []);
  const scopePosts = social.posts.filter(post => post.platform === platform && post.worldId === "daily" && post.branchId === "main" && post.at <= Date.now());
  const follows = social.following[platform] ?? [];
  const posts = scopePosts.filter(post => (!profile || post.authorId === profile) && (!query || (post.text + post.authorName).toLowerCase().includes(query.toLowerCase())) && (profile || tab !== "following" || follows.includes(post.authorId) || post.reposts.some(id => follows.includes(id))) && (tab !== "saved" || post.saved));
  const whoName = (id: string) => id === "me" ? "我" : characters.find(item => item.id === id)?.name ?? scopePosts.find(post => post.authorId === id)?.authorName ?? "已删除角色";
  async function pickImage(file?: File) { if (!file || uploading) return; setUploading(true); setError(""); try { if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 2 * 1024 * 1024) throw new Error("请选择 2MB 内的 PNG/JPEG/WebP/GIF 图片"); const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); }); const id = await saveImage(data); if (!id) throw new Error("图片存储失败，请减少资源后重试"); setImageId(id); } catch (e) { setError(e instanceof Error ? e.message : "读取图片失败"); } finally { setUploading(false); } }
  async function generate(replyId?: string) { if (busy || author === "me") return; const controller = new AbortController(); abort.current = controller; setBusy(true); setError(""); try { await generateSocial(platform, author, replyId, controller.signal); } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "发布失败"); } finally { setBusy(false); } }
  function renderPost(post: SocialPost) { return <article key={post.id} className="social-post" data-post-id={post.id}>
    <button type="button" className="social-author" onClick={() => setProfile(post.authorId)}>{post.authorName}</button><small> @{post.authorId === "me" ? "me" : post.authorId.slice(0, 8)} · {new Date(post.at).toLocaleString()}</small>
    {post.parentId && <small className="social-parent">回复：{scopePosts.find(item => item.id === post.parentId)?.text ?? "原帖已移除"}</small>}
    {photos && !post.parentId && (gallery || post.imageId) && <SocialImage id={post.imageId} alt={post.text} />}<p>{post.text}</p><div className="social-actions">
      <button type="button" aria-label={`点赞${post.id}`} aria-pressed={post.likes.includes(author)} onClick={() => social.react(post.id, author, "likes")}>♡ {post.likes.length}</button>
      <button type="button" aria-label={`转发${post.id}`} aria-pressed={post.reposts.includes(author)} onClick={() => social.react(post.id, author, "reposts")}>转发 {post.reposts.length}</button>
      <button type="button" onClick={() => { setParent(post.id); document.getElementById("social-draft")?.focus(); }}>回复</button>
      <button type="button" aria-label={`收藏${post.id}`} aria-pressed={post.saved} onClick={() => social.save(post.id)}>{post.saved ? "取消收藏" : "收藏"}</button>
      {author !== "me" && <button type="button" disabled={busy} onClick={() => void generate(post.id)}>角色回复</button>}
      <button type="button" aria-label={`删除帖子${post.id}`} disabled={busy} onClick={() => { if (confirm("删除帖子及其回复？共同记忆来源也会撤回。")) { social.remove(post.id); if (parent === post.id) setParent(undefined); } }}>删除</button>
    </div>{post.likes.length > 0 && <small>点赞：{post.likes.map(whoName).join("、")}</small>}{post.reposts.length > 0 && <small>转发：{post.reposts.map(whoName).join("、")}</small>}
  </article>; }
  return <div className={`social-app social-network ${gallery ? "instagram-app" : ""}`}><header><h2>{platform === "xiaohongshu" ? "小红书" : gallery ? "Instagram" : platform === "weibo" ? "微博" : "推特"}</h2><small>日常世界 · 公开动态 · 虚拟社交</small></header>
    <nav className="social-actions">{[["all", "推荐"], ["following", "关注"], ["saved", "收藏"]].map(([id, name]) => <button type="button" key={id} aria-pressed={tab === id && !profile} onClick={() => { setTab(id); setProfile(null); }}>{name}</button>)}<button type="button" onClick={() => setProfile("me")}>我的主页</button></nav>
    <label className="field">搜索帖子或角色<input aria-label="搜索帖子或角色" value={query} onChange={event => setQuery(event.target.value)} /></label>
    {(platform === "weibo" || platform === "xiaohongshu") && <section aria-label="话题广场"><h3>话题广场</h3><div className="social-actions">{[...new Set(scopePosts.flatMap(post => [...post.text.matchAll(/#([^\s#]{1,24})/g)].map(match => match[1])))].slice(0, 12).map(tag => <button type="button" key={tag} onClick={() => { setQuery(`#${tag}`); setProfile(null); setTab("all"); }}>#{tag} · {scopePosts.filter(post => post.text.includes(`#${tag}`)).length}</button>)}</div><small>话题来自本世界已发布内容，未接入真实热搜。</small></section>}
    <details><summary>发现角色</summary>{characters.map(character => <div key={character.id}><button type="button" onClick={() => setProfile(character.id)}>{character.name}</button><button type="button" aria-label={`关注${character.name}`} aria-pressed={follows.includes(character.id)} onClick={() => social.follow(platform, character.id)}>{follows.includes(character.id) ? "取消关注" : "关注"}</button></div>)}</details>
    {profile && <section className="social-profile"><button type="button" onClick={() => setProfile(null)}>返回时间线</button><h3>{whoName(profile)}</h3><p>{characters.find(item => item.id === profile)?.tagline ?? "个人主页"}</p><small>{scopePosts.filter(post => post.authorId === profile).length} 条动态</small>{profile !== "me" && <button type="button" onClick={() => social.follow(platform, profile)}>{follows.includes(profile) ? "取消关注" : "关注"}</button>}</section>}
    <section className="social-compose"><label className="field">互动身份<select aria-label="社交互动身份" value={author} disabled={busy} onChange={event => setAuthor(event.target.value)}><option value="me">我</option>{characters.map(character => <option key={character.id} value={character.id}>{character.name}</option>)}</select></label><small>角色身份可模拟点赞和转发；角色正文由模型生成。</small>
      {parent && <p>回复：{scopePosts.find(post => post.id === parent)?.text ?? "已删除帖子"}<button type="button" onClick={() => setParent(undefined)}>取消回复</button></p>}
      {platform === "xiaohongshu" && <p className="field-hint">生活笔记 · 第一行作为标题，可使用 #话题 分类；收藏可在上方单独查阅。</p>}
      <textarea id="social-draft" aria-label="帖子正文" maxLength={1000} placeholder="此刻想说什么？" value={draft} onChange={event => setDraft(event.target.value)} />
      {photos && !parent && <label className="field">添加配图<input type="file" aria-label="社交配图" disabled={busy || uploading} accept="image/png,image/jpeg,image/webp,image/gif" onChange={event => void pickImage(event.target.files?.[0])} />{imageId && <><SocialImage id={imageId} alt="待发布配图" /><button type="button" onClick={() => setImageId(undefined)}>移除配图</button></>}</label>}
      <button type="button" disabled={busy || uploading || !draft.trim()} onClick={() => { try { social.publish(platform, "me", "我", draft, parent, parent ? undefined : imageId); setDraft(""); setImageId(undefined); setParent(undefined); setError(""); } catch (e) { setError(String(e)); } }}>发布{parent ? "回复" : "帖子"}</button>
      {author !== "me" && <button type="button" disabled={busy} onClick={() => void generate(parent)}>让角色发{parent ? "回复" : "动态"}</button>}{busy && <button type="button" onClick={() => abort.current?.abort()}>停止生成</button>}
      {error && <p role="alert">{error}</p>}
    </section><section aria-label="社交时间线">{gallery ? detail && scopePosts.some(post => post.id === detail) ? <div className="social-detail"><button type="button" onClick={() => setDetail(undefined)}>返回图文网格</button>{scopePosts.filter(post => post.id === detail || post.parentId === detail).sort((a, b) => a.at - b.at).map(renderPost)}</div> : <div className="social-gallery">{posts.filter(post => !post.parentId).map(post => <button type="button" className="social-grid-card" aria-label={`查看图文${post.text}`} key={post.id} onClick={() => setDetail(post.id)}><SocialImage id={post.imageId} alt={post.text} /><span>{post.text}</span><small>{post.authorName}</small></button>)}</div> : posts.length ? posts.map(renderPost) : <p>暂无匹配动态，发布一条或发现更多角色。</p>}</section>
  </div>;
}

export default function SocialApp(props: { platform?: SocialPlatform; appId?: string }) { const active=useStoryStore(state=>state.activeRunId); const twitter=!props.platform&&props.appId==="twitter"||props.platform==="twitter"; return <div style={{height:"100%",display:"flex",flexDirection:"column",minHeight:0}}>{twitter&&<WorldModeSelector/>}<div style={{flex:1,minHeight:0}}>{twitter&&active?<StoryChannel kind="post"/>:<DailySocialApp {...props}/>}</div></div>; }