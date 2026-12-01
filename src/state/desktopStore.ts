import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";

export function orderedAppIds(available: string[], preferred: string[]): string[] {
  const valid = new Set(available);
  return [...new Set([...preferred, ...available])].filter(id => valid.has(id));
}
interface DesktopState {
  order: string[]; hidden: string[]; dock: string[]; pageSize: number;
  toggleHidden: (id: string) => void;
  show: (id: string) => void;
  move: (id: string, direction: -1 | 1, available: string[]) => void;
  toggleDock: (id: string, available?: string[]) => void;
  setPageSize: (size: number) => void;
}
export const useDesktopStore = create<DesktopState>()(persist((set) => ({
  order: ["worldbook", "settings"], hidden: ["notes", "moments", "store"], dock: ["chat", "contacts"], pageSize: 8,
  toggleHidden: id => set(state => ({ hidden: state.hidden.includes(id) ? state.hidden.filter(item => item !== id) : [...state.hidden, id], dock: state.dock.filter(item => item !== id) })),
  show: id => set(state => ({ hidden: state.hidden.filter(item => item !== id) })),
  move: (id, direction, available) => set(state => {
    const order = orderedAppIds(available, state.order); const index = order.indexOf(id); const next = index + direction;
    if (index < 0 || next < 0 || next >= order.length) return state;
    [order[index], order[next]] = [order[next], order[index]];
    return { order, dock: state.dock.slice().sort((a, b) => order.indexOf(a) - order.indexOf(b)) };
  }),
  toggleDock: (id, available) => set(state => {
    const dock = state.dock.filter(item => !available || available.includes(item));
    return dock.includes(id) ? { dock: dock.filter(item => item !== id) } : dock.length >= 4 ? state : { dock: [...dock, id], hidden: state.hidden.filter(item => item !== id) };
  }),
  setPageSize: size => set({ pageSize: [4, 8, 12].includes(size) ? size : 8 }),
}), { name: "purin.desktop", version: 1, storage: createJSONStorage(() => safeLocalStorage),
  merge: (persisted, current) => {
    const saved = persisted && typeof persisted === "object" ? persisted as Record<string, unknown> : {};
    const list = (key: string, fallback: string[]) => Array.isArray(saved[key]) ? [...new Set((saved[key] as unknown[]).filter((value): value is string => typeof value === "string" && !!value.trim()))] : fallback;
    return { ...current, order: list("order", current.order), hidden: list("hidden", current.hidden), dock: list("dock", current.dock).slice(0, 4), pageSize: [4, 8, 12].includes(Number(saved.pageSize)) ? Number(saved.pageSize) : current.pageSize };
  },
}));
