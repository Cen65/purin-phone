import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
import { canPlaceWidget, firstWidgetPosition, type DesktopWidget, type WidgetKind } from "../core/widget-layout";
interface WidgetsState {
  widgets: DesktopWidget[];
  add: (kind: WidgetKind) => boolean;
  update: (id: string, patch: Partial<Omit<DesktopWidget, "id" | "kind">>) => boolean;
  remove: (id: string) => void;
}
export const useWidgetsStore = create<WidgetsState>()(persist((set, get) => ({
  widgets: [],
  add: kind => {
    const widget = firstWidgetPosition(get().widgets, { id: uid(), kind, size: kind === "calendar" || kind === "profile" ? "medium" : "small", row: 0, col: 0 });
    if (!widget) return false;set(state => ({ widgets: [...state.widgets, widget] }));return true;
  },
  update: (id, patch) => {
    const existing = get().widgets.find(widget => widget.id === id); if (!existing) return false;
    const next = { ...existing, ...patch }; if (!canPlaceWidget(get().widgets, next)) return false;
    set(state => ({ widgets: state.widgets.map(widget => widget.id === id ? next : widget) }));return true;
  },
  remove: id => set(state => ({ widgets: state.widgets.filter(widget => widget.id !== id) })),
}), { name: "purin.widgets", version: 1, storage: createJSONStorage(() => safeLocalStorage),
  merge: (persisted, current) => {
    const input = (persisted as { widgets?: unknown } | undefined)?.widgets;const widgets: DesktopWidget[] = [];
    if (Array.isArray(input)) for (const item of input) {
      if (!item || typeof item.id !== "string" || widgets.some(widget => widget.id === item.id) || !["clock", "calendar", "profile", "anniversary"].includes(item.kind)) continue;
      if (canPlaceWidget(widgets, item)) widgets.push({ ...item, title: typeof item.title === "string" ? item.title.slice(0, 30) : undefined, date: typeof item.date === "string" ? item.date : undefined, characterId: typeof item.characterId === "string" ? item.characterId : undefined });
    }
    return { ...current, widgets };
  },
}));
