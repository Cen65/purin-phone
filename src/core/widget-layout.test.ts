import { beforeEach, expect, it } from "vitest";
import { calendarDayDifference, canPlaceWidget, firstWidgetPosition, type DesktopWidget } from "./widget-layout";
import { useWidgetsStore } from "../state/widgetsStore";
beforeEach(() => useWidgetsStore.setState({ widgets: [] }));
const clock: DesktopWidget = { id: "a", kind: "clock", size: "small", row: 0, col: 0 };
it("阻止重叠、越界、非法尺寸；允许移动自身和寻找空位", () => {
  expect(canPlaceWidget([clock], { ...clock, id: "b" })).toBe(false);
  expect(canPlaceWidget([clock], { ...clock, col: 2 })).toBe(true);
  expect(canPlaceWidget([], { ...clock, col: 3 })).toBe(false);
  expect(canPlaceWidget([], { ...clock, size: "__proto__" as "small" })).toBe(false);
  expect(firstWidgetPosition([clock], { ...clock, id: "b" })?.col).toBe(2);
});
it("组件区满时不覆盖，移除后可添加，调整失败保留原位置", () => {
  const store = useWidgetsStore.getState();for (let i = 0; i < 8; i++) expect(store.add("clock")).toBe(true);
  expect(store.add("calendar")).toBe(false);const original = useWidgetsStore.getState().widgets[0];
  expect(store.update(original.id, { size: "wide" })).toBe(false);expect(useWidgetsStore.getState().widgets[0]).toEqual(original);
  store.remove(original.id);expect(store.add("clock")).toBe(true);
});
it("日历日期校验、跨年与闰年不按 24 小时推算本地日界", () => {
  expect(calendarDayDifference("2024-02-29", new Date(2024, 2, 1))).toBe(1);
  expect(calendarDayDifference("2025-02-29", new Date(2025, 2, 1))).toBeNull();
  expect(calendarDayDifference("2027-01-01", new Date(2026, 11, 31))).toBe(-1);
});
