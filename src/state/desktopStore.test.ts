import { beforeEach, expect, it } from "vitest";
import { useDesktopStore, orderedAppIds } from "./desktopStore";
beforeEach(() => useDesktopStore.setState({ order: ["worldbook", "settings"], hidden: ["notes", "moments", "store"], dock: ["chat", "contacts"], pageSize: 8 }));
it("排除失效 ID 与重复项，新安装应用不丢失", () => {
  expect(orderedAppIds(["a", "b", "new"], ["gone", "b", "b"])).toEqual(["b", "a", "new"]);
});
it("隐藏不卸载，重新显示恢复，Dock 最多四项", () => {
  const store = useDesktopStore.getState();store.toggleHidden("chat");expect(useDesktopStore.getState().dock).not.toContain("chat");
  store.show("chat");store.toggleDock("chat");store.toggleDock("worldbook");store.toggleDock("settings");store.toggleDock("overflow");
  expect(useDesktopStore.getState().dock).toHaveLength(4);
  store.toggleDock("new", ["new"]);expect(useDesktopStore.getState().dock).toEqual(["new"]);
});
it("移动有边界，分页密度受限", () => {
  const store = useDesktopStore.getState();store.move("settings", -1, ["worldbook", "settings"]);
  expect(useDesktopStore.getState().order).toEqual(["settings", "worldbook"]);store.move("settings", -1, ["worldbook", "settings"]);
  expect(useDesktopStore.getState().order).toEqual(["settings", "worldbook"]);store.setPageSize(4);expect(useDesktopStore.getState().pageSize).toBe(4);store.setPageSize(0);expect(useDesktopStore.getState().pageSize).toBe(8);
});
