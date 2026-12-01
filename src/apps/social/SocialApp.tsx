import { useEffect, useRef, useState } from "react";
import { useSocialStore, type SocialPlatform, type SocialPost } from "../../state/socialStore";
import { useCharactersStore } from "../../state/charactersStore";
import { generateSocial } from "../../ai/social";

export default function SocialApp({ platform = "twitter" }: { platform?: SocialPlatform; appId?: string }) {
  const social = useSocialStore(); const characters = useCharactersStore(state => state.characters);
  const [draft, setDraft] = useState(""); const [query, setQuery] = useState(""); const [author, setAuthor] = useState("me");
  const [profile, setProfile] = useState<string | null>(null); const [tab, setTab] = useState("all");
  const [parent, setParent] = useState<string | undefined>(); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null); useEffect(() => () => abort.current?.abort(), []);
  const scopePosts = social.posts.filter(post => post.platform === platform && post.worldId === "daily" && post.branchId === "main" && post.at <= Date.now());
  const follows = social.following[platform] ?? [];
  const posts = scopePosts.filter(post => (!profile || post.authorId === profile) && (!query || (post.text + post.authorName).toLowerCase().includes(query.toLowerCase())) && (profile || tab !== "following" || follows.includes(post.authorId) || post.reposts.some(id => follows.includes(id))) && (tab !== "saved" || post.saved));
  const whoName = (id: string) => id === "me" ? "我" : characters.find(item => item.id === id)?.name ?? scopePosts.find(post => post.authorId === id)?.authorName ?? "已删除角色";
  async function generate(replyId?: string) { if (busy || author === "me") return; const controller = new AbortController(); abort.current = controller; setBusy(true); setError(""); try { await generateSocial(platform, author, replyId, controller.signal); } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "发布失败"); } finally { setBusy(false); } }
  function renderPost(post: SocialPost) { return <article key={post.id} className="social-post" data-post-id={post.id}>
    <button type="button" className="social-author" onClick={() => setProfile(post.authorId)}>{post.authorName}</button><small> @{post.authorId === "me" ? "me" : post.authorId.slice(0, 8)} · {new Date(post.at).toLocaleString()}</small>
    {post.parentId && <small className="social-parent">回复：{scopePosts.find(item => item.id === post.parentId)?.text ?? "原帖已移除"}</small>}
    <p>{post.text}</p><div className="social-actions">
      <button type="button" aria-label={`点赞${post.id}`} aria-pressed={post.likes.includes(author)} onClick={() => social.react(post.id, author, "likes")}>♡ {post.likes.length}</button>
      <button type="button" aria-label={`转发${post.id}`} aria-pressed={post.reposts.includes(author)} onClick={() => social.react(post.id, author, "reposts")}>转发 {post.reposts.length}</button>
      <button type="button" onClick={() => { setParent(post.id); document.getElementById("social-draft")?.focus(); }}>回复</button>
      <button type="button" aria-label={`收藏${post.id}`} aria-pressed={post.saved} onClick={() => social.save(post.id)}>{post.saved ? "取消收藏" : "收藏"}</button>
      {author !== "me" && <button type="button" disabled={busy} onClick={() => void generate(post.id)}>角色回复</button>}
      <button type="button" aria-label={`删除帖子${post.id}`} disabled={busy} onClick={() => { if (confirm("删除帖子及其回复？共同记忆来源也会撤回。")) { social.remove(post.id); if (parent === post.id) setParent(undefined); } }}>删除</button>
    </div>{post.likes.length > 0 && <small>点赞：{post.likes.map(whoName).join("、")}</small>}{post.reposts.length > 0 && <small>转发：{post.reposts.map(whoName).join("、")}</small>}
  </article>; }
  return <div className="social-app"><header><h2>推特</h2><small>日常世界 · 公开动态 · 虚拟社交</small></header>
    <nav className="social-actions">{[["all", "推荐"], ["following", "关注"], ["saved", "收藏"]].map(([id, name]) => <button type="button" key={id} aria-pressed={tab === id && !profile} onClick={() => { setTab(id); setProfile(null); }}>{name}</button>)}<button type="button" onClick={() => setProfile("me")}>我的主页</button></nav>
    <label className="field">搜索帖子或角色<input aria-label="搜索帖子或角色" value={query} onChange={event => setQuery(event.target.value)} /></label>
    <details><summary>发现角色</summary>{characters.map(character => <div key={character.id}><button type="button" onClick={() => setProfile(character.id)}>{character.name}</button><button type="button" aria-label={`关注${character.name}`} aria-pressed={follows.includes(character.id)} onClick={() => social.follow(platform, character.id)}>{follows.includes(character.id) ? "取消关注" : "关注"}</button></div>)}</details>
    {profile && <section className="social-profile"><button type="button" onClick={() => setProfile(null)}>返回时间线</button><h3>{whoName(profile)}</h3><p>{characters.find(item => item.id === profile)?.tagline ?? "个人主页"}</p><small>{scopePosts.filter(post => post.authorId === profile).length} 条动态</small>{profile !== "me" && <button type="button" onClick={() => social.follow(platform, profile)}>{follows.includes(profile) ? "取消关注" : "关注"}</button>}</section>}
    <section className="social-compose"><label className="field">互动身份<select aria-label="社交互动身份" value={author} disabled={busy} onChange={event => setAuthor(event.target.value)}><option value="me">我</option>{characters.map(character => <option key={character.id} value={character.id}>{character.name}</option>)}</select></label><small>角色身份可模拟点赞和转发；角色正文由模型生成。</small>
      {parent && <p>回复：{scopePosts.find(post => post.id === parent)?.text ?? "已删除帖子"}<button type="button" onClick={() => setParent(undefined)}>取消回复</button></p>}
      <textarea id="social-draft" aria-label="帖子正文" maxLength={1000} placeholder="此刻想说什么？" value={draft} onChange={event => setDraft(event.target.value)} />
      <button type="button" disabled={busy || !draft.trim()} onClick={() => { try { social.publish(platform, "me", "我", draft, parent); setDraft(""); setParent(undefined); setError(""); } catch (e) { setError(String(e)); } }}>发布{parent ? "回复" : "帖子"}</button>
      {author !== "me" && <button type="button" disabled={busy} onClick={() => void generate(parent)}>让角色发{parent ? "回复" : "动态"}</button>}{busy && <button type="button" onClick={() => abort.current?.abort()}>停止生成</button>}
      {error && <p role="alert">{error}</p>}
    </section><section aria-label="社交时间线">{posts.length ? posts.map(renderPost) : <p>暂无匹配动态，发布一条或发现更多角色。</p>}</section>
  </div>;
}
