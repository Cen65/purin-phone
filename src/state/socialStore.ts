import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
import { DAILY_SCOPE, useWorldEventsStore, type WorldScope } from "./worldEventsStore";

export type SocialPlatform = "twitter" | "instagram" | "weibo" | "xiaohongshu";
export interface SocialPost extends WorldScope { id: string; platform: SocialPlatform; authorId: string; authorName: string; text: string; at: number; parentId?: string; imageId?: string; likes: string[]; reposts: string[]; saved: boolean }
interface State {
  posts: SocialPost[]; following: Record<string, string[]>;
  publish: (platform: SocialPlatform, authorId: string, authorName: string, text: string, parentId?: string, imageId?: string) => SocialPost;
  remove: (id: string) => void; react: (id: string, who: string, kind: "likes" | "reposts") => void;
  save: (id: string) => void; follow: (platform: SocialPlatform, who: string) => void;
}
export const useSocialStore = create<State>()(persist((set, get) => ({
  posts: [], following: {},
  publish: (platform, authorId, authorName, text, parentId, imageId) => {
    if (!authorId || !authorName.trim() || !text.trim() || text.length > 1000) throw new Error("帖子需要 1–1000 字");
    const parent = parentId ? get().posts.find(post => post.id === parentId && post.platform === platform) : undefined;
    if (parentId && !parent) throw new Error("原帖已经删除");
    const post: SocialPost = { ...DAILY_SCOPE, id: uid(), platform, authorId, authorName, text: text.trim(), parentId, imageId, at: Date.now(), likes: [], reposts: [], saved: false };
    useWorldEventsStore.getState().record({ ...DAILY_SCOPE, type: "social.post", sourceId: post.id, actorId: authorId, text: `[${platform}${parentId ? " 回复" : ""}] ${post.text}`, occurredAt: post.at });
    set(state => ({ posts: [post, ...state.posts] })); return post;
  },
  remove: id => {
    const removed = new Set([id]); let before = 0;
    while (before !== removed.size) { before = removed.size; for (const post of get().posts) if (post.parentId && removed.has(post.parentId)) removed.add(post.id); }
    for (const post of get().posts.filter(post => removed.has(post.id))) useWorldEventsStore.getState().withdraw(post, "social.post", post.id);
    set(state => ({ posts: state.posts.filter(post => !removed.has(post.id)) }));
  },
  react: (id, who, kind) => { if (!who) return; set(state => ({ posts: state.posts.map(post => post.id !== id ? post : { ...post, [kind]: post[kind].includes(who) ? post[kind].filter(item => item !== who) : [...post[kind], who] }) })); },
  save: id => set(state => ({ posts: state.posts.map(post => post.id === id ? { ...post, saved: !post.saved } : post) })),
  follow: (platform, who) => { if (who === "me" || !who) return; set(state => { const ids = state.following[platform] ?? []; return { following: { ...state.following, [platform]: ids.includes(who) ? ids.filter(id => id !== who) : [...ids, who] } }; }); },
}), { name: "purin.social", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
