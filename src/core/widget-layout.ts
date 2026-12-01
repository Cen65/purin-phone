export type WidgetKind = "clock" | "calendar" | "profile" | "anniversary";
export type WidgetSize = "small" | "medium" | "wide";
export const WIDGET_SIZES: Record<WidgetSize, { width: number; height: number }> = { small: { width: 2, height: 1 }, medium: { width: 2, height: 2 }, wide: { width: 4, height: 1 } };
export interface DesktopWidget { id: string; kind: WidgetKind; size: WidgetSize; row: number; col: number; characterId?: string; date?: string; title?: string }
export function canPlaceWidget(widgets: DesktopWidget[], widget: DesktopWidget): boolean {
  if (!Object.hasOwn(WIDGET_SIZES, widget.size)) return false;
  const size = WIDGET_SIZES[widget.size];
  if (!size || !Number.isInteger(widget.row) || !Number.isInteger(widget.col) || widget.row < 0 || widget.col < 0 || widget.row + size.height > 4 || widget.col + size.width > 4) return false;
  return widgets.filter(item => item.id !== widget.id).every(item => {
    const other = WIDGET_SIZES[item.size];
    return widget.col + size.width <= item.col || item.col + other.width <= widget.col || widget.row + size.height <= item.row || item.row + other.height <= widget.row;
  });
}
export function firstWidgetPosition(widgets: DesktopWidget[], widget: DesktopWidget): DesktopWidget | null {
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) { const next = { ...widget, row, col }; if (canPlaceWidget(widgets, next)) return next; }
  return null;
}
export function calendarDayDifference(date: string, now = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const [year, month, day] = date.split("-").map(Number); const parsed = new Date(year, month - 1, day);
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) return null;
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(year, month - 1, day)) / 86400000);
}
