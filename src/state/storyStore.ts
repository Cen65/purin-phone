import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
import { useWorldEventsStore } from "./worldEventsStore";
export interface StoryNode { id: string; title: string; text: string; choices: { label: string; target: string }[]; characterId?: string; sms?: string; post?: string; status?: string }
export interface Story { id: string; title: string; start: string; nodes: StoryNode[]; worldbookIds: string[] }
export interface StoryStep { id: string; nodeId: string; title: string; text: string; clock: number; choice?: string }
export interface StoryRun { id: string; story: Story; log: StoryStep[]; checkpoint?: StoryStep[] }
export function validateStory(story: Story): void {
  if (!story.title.trim() || story.title.length > 100 || !story.nodes.length || story.nodes.length > 100) throw new Error("需要标题与1–100个场景");
  const ids = new Set(story.nodes.map(node => node.id)); if (ids.size !== story.nodes.length || !ids.has(story.start)) throw new Error("场景ID重复或起点不存在");
  for (const node of story.nodes) if (!node.id || !node.title.trim() || !node.text.trim() || node.text.length > 5000 || node.choices.length > 8 || node.choices.some(choice => !choice.label.trim() || !ids.has(choice.target))) throw new Error("场景内容、选择或目标无效");
  for (const node of story.nodes) if ([node.sms,node.post,node.status].some(text=>text && (!node.characterId || typeof text!=="string" || text.length>1000))) throw new Error("剧情动态需要角色，正文最多1000字");
}
interface State { stories: Story[]; runs: StoryRun[]; activeRunId: string; activate: (id: string) => void; save: (story: Story) => void; start: (storyId: string) => StoryRun; choose: (runId: string, index: number) => void; checkpoint: (runId: string) => void; restore: (runId: string) => void; fork: (runId: string) => StoryRun }
function record(run: StoryRun, step: StoryStep) { useWorldEventsStore.getState().record({ worldId: run.story.id, branchId: run.id, sourceId: step.id, type: "story.step", actorId: "narrator", text: `${step.title}：${step.text}${step.choice ? `（选择：${step.choice}）` : ""}`, occurredAt: step.clock }); }
export const useStoryStore = create<State>()(persist((set, get) => ({
  stories: [], runs: [], activeRunId: "", activate: activeRunId => { if (activeRunId && !get().runs.some(run => run.id === activeRunId)) throw new Error("剧情分支不存在"); set({activeRunId}); },
  save: story => { validateStory(story); const snapshot = structuredClone(story); set(state => ({ stories: [...state.stories.filter(item => item.id !== story.id), snapshot] })); },
  start: storyId => { const story = get().stories.find(item => item.id === storyId); if (!story) throw new Error("主线不存在"); validateStory(story); const node = story.nodes.find(item => item.id === story.start)!; const step: StoryStep = { id: uid(), nodeId: node.id, title: node.title, text: node.text, clock: Date.now() }; const run: StoryRun = { id: uid(), story: structuredClone(story), log: [step] }; record(run, step); set(state => ({ runs: [...state.runs, run] })); return run; },
  choose: (runId, index) => { const run = get().runs.find(item => item.id === runId); if (!run) throw new Error("存档不存在"); const node = run.story.nodes.find(item => item.id === run.log.at(-1)?.nodeId); const choice = node?.choices[index]; if (!choice) throw new Error("选择不存在"); const next = run.story.nodes.find(item => item.id === choice.target)!; const step: StoryStep = { id: uid(), nodeId: next.id, title: next.title, text: next.text, choice: choice.label, clock: run.log.at(-1)!.clock + 3600000 }; record(run, step); set(state => ({ runs: state.runs.map(item => item.id === runId ? { ...item, log: [...item.log, step] } : item) })); },
  checkpoint: runId => set(state => ({ runs: state.runs.map(run => run.id === runId ? { ...run, checkpoint: structuredClone(run.log) } : run) })),
  restore: runId => { const run = get().runs.find(item => item.id === runId); if (!run?.checkpoint) throw new Error("尚无手动存档"); const kept = new Set(run.checkpoint.map(step => step.id)); for (const step of run.log) if (!kept.has(step.id)) useWorldEventsStore.getState().withdraw({ worldId: run.story.id, branchId: run.id }, "story.step", step.id); set(state => ({ runs: state.runs.map(item => item.id === runId ? { ...item, log: structuredClone(run.checkpoint!) } : item) })); },
  fork: runId => { const original = get().runs.find(item => item.id === runId); if (!original) throw new Error("存档不存在"); const run = { ...structuredClone(original), id: uid() }; for (const step of run.log) record(run, step); set(state => ({ runs: [...state.runs, run] })); return run; },
}), { name: "purin.stories", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
