import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { parseBeautyPack, type BeautyPack } from "../core/beauty-pack";
import { useDesktopStore } from "./desktopStore";
import { useWidgetsStore } from "./widgetsStore";
interface Snapshot { active: BeautyPack | null; desktop: NonNullable<BeautyPack["desktop"]>; widgets: NonNullable<BeautyPack["widgets"]> }
interface BeautyState { active: BeautyPack | null; previous: Snapshot | null; apply: (pack: BeautyPack, appearanceOnly?: boolean) => void; undo: () => void; clear: () => void }
export const useBeautyStore = create<BeautyState>()(persist((set, get) => ({
  active: null, previous: null,
  apply: (input,appearanceOnly=false) => {
    const pack = parseBeautyPack(JSON.stringify(input));const desktop = useDesktopStore.getState();
    const previous: Snapshot = { active: get().active, desktop: { order: [...desktop.order], hidden: [...desktop.hidden], dock: [...desktop.dock], pageSize: desktop.pageSize }, widgets: structuredClone(useWidgetsStore.getState().widgets) };
    if (!appearanceOnly && pack.desktop) useDesktopStore.setState(pack.desktop);
    if (!appearanceOnly && pack.widgets) useWidgetsStore.setState({ widgets: pack.widgets });
    set({ active: pack, previous });
  },
  undo: () => { const previous = get().previous;if (!previous) return;useDesktopStore.setState(previous.desktop);useWidgetsStore.setState({ widgets: previous.widgets });set({ active: previous.active, previous: null }); },
  clear: () => set({ active: null }),
}), { name: "purin.beauty", version: 1, storage: createJSONStorage(() => safeLocalStorage), partialize: state => ({ active: state.active }),
  merge: (persisted, current) => { try { const active = (persisted as { active?: unknown })?.active;return { ...current, active: active ? parseBeautyPack(JSON.stringify(active)) : null }; } catch { return current; } },
}));
