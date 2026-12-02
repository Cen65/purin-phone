import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
export const HEALTH_KINDS = { water: { name: "饮水", unit: "毫升", max: 20000 }, sleep: { name: "睡眠", unit: "小时", max: 24 }, exercise: { name: "运动", unit: "分钟", max: 1440 }, food: { name: "饮食", unit: "千卡", max: 20000 }, cycle: { name: "周期记录", unit: "次", max: 1 } };
export type HealthKind = keyof typeof HEALTH_KINDS;
export interface HealthEntry { id: string; kind: HealthKind; date: string; value: number; note: string }
interface State { entries: HealthEntry[]; cycleEnabled: boolean; enableCycle: (enabled: boolean) => void; add: (kind: HealthKind, date: string, value: number, note: string, id?: string) => void; remove: (id: string) => void }
export const useHealthStore = create<State>()(persist((set, get) => ({
  entries: [], cycleEnabled: false, enableCycle: cycleEnabled => set({ cycleEnabled }),
  add: (kind, date, value, note, id) => { if (!Object.hasOwn(HEALTH_KINDS, kind) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date || !Number.isFinite(value) || value <= 0 || value > HEALTH_KINDS[kind].max || note.length > 500) throw new Error("日期、数值或备注无效，请检查单位与输入范围"); if (kind === "cycle" && !get().cycleEnabled) throw new Error("请先主动开启周期记录"); if (id && !get().entries.some(entry => entry.id === id)) throw new Error("记录已不存在"); set(state => ({ entries: id ? state.entries.map(entry => entry.id === id ? { id, kind, date, value, note: note.trim() } : entry) : [...state.entries, { id: uid(), kind, date, value, note: note.trim() }] })); },
  remove: id => set(state => ({ entries: state.entries.filter(entry => entry.id !== id) })),
}), { name: "purin.health", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
