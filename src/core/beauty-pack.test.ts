import { beforeEach, expect, it } from "vitest";
import { parseBeautyPack } from "./beauty-pack";
import { useBeautyStore } from "../state/beautyStore";
import { useDesktopStore } from "../state/desktopStore";
import { useWidgetsStore } from "../state/widgetsStore";
const basic = { type: "purin.beauty", version: 1, name: "清白", colors: { "c-text": "#303640" }, icons: {}, iconRadius: 18, cardRadius: 24 };
beforeEach(() => { useBeautyStore.setState({ active: null, previous: null });useDesktopStore.setState({ order: ["settings"], hidden: [], dock: ["chat"], pageSize: 8 });useWidgetsStore.setState({ widgets: [] }); });
it("包格式往返并拒绝不支持的类型、网络资源、颜色表达式与大包", () => {
  expect(parseBeautyPack(JSON.stringify(basic)).name).toBe("清白");
  for (const patch of [{ version: 99 }, { wallpaper: "https://example.com/wallpaper.png" }, { colors: { "c-text": "url(javascript:alert(1))" } }, { font: "data:text/html;base64,AA==" }]) expect(() => parseBeautyPack(JSON.stringify({ ...basic, ...patch }))).toThrow();
  expect(() => parseBeautyPack(" ".repeat(1_500_001))).toThrow();
});
it("组件包布局必须无碰撞且 ID 唯一", () => {
  const widget = { id: "w", kind: "clock", row: 0, col: 0, size: "small" };
  expect(() => parseBeautyPack(JSON.stringify({ ...basic, widgets: [widget, { ...widget, id: "other" }] }))).toThrow();
  expect(() => parseBeautyPack(JSON.stringify({ ...basic, widgets: [widget, { ...widget, col: 2 }] }))).toThrow();
});
it("应用和撤销同时恢复布局与组件；失败包没有副作用", () => {
  const pack = parseBeautyPack(JSON.stringify({ ...basic, desktop: { order: ["chat"], hidden: ["settings"], dock: ["contacts"], pageSize: 4 }, widgets: [{ id: "w", kind: "clock", row: 0, col: 0, size: "small" }] }));
  useBeautyStore.getState().apply(pack);expect(useDesktopStore.getState().dock).toEqual(["contacts"]);expect(useWidgetsStore.getState().widgets).toHaveLength(1);
  useBeautyStore.getState().undo();expect(useDesktopStore.getState().dock).toEqual(["chat"]);expect(useWidgetsStore.getState().widgets).toEqual([]);expect(useBeautyStore.getState().active).toBeNull();
  expect(() => useBeautyStore.getState().apply({ ...pack, name: "" })).toThrow();expect(useBeautyStore.getState().active).toBeNull();
});
