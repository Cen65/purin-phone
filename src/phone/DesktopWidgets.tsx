import { Icon } from "../core/icons";
import { useEffect, useState } from "react";
import { useWidgetsStore } from "../state/widgetsStore";
import { useCharactersStore } from "../state/charactersStore";
import { AvatarView } from "../core/avatars";
import { calendarDayDifference, WIDGET_SIZES, type DesktopWidget, type WidgetKind, type WidgetSize } from "../core/widget-layout";

const names: Record<WidgetKind, string> = { clock: "时钟", calendar: "日历", profile: "角色卡", anniversary: "纪念日" };
export function WidgetBoard({ onConfigure }: { onConfigure?: () => void } = {}) {
  const widgets = useWidgetsStore(state => state.widgets);const [now, setNow] = useState(new Date());
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
  if (!widgets.length) return null;
  return <section className="widget-board" aria-label="桌面小组件">{widgets.map(widget => <article key={widget.id} className={`desktop-widget widget-${widget.kind}`} aria-label={`${names[widget.kind]}小组件`}
    style={{ gridColumn: `${widget.col + 1} / span ${WIDGET_SIZES[widget.size].width}`, gridRow: `${widget.row + 1} / span ${WIDGET_SIZES[widget.size].height}` }}>
    <WidgetContent widget={widget} now={now} onConfigure={onConfigure} />
  </article>)}</section>;
}
function WidgetContent({ widget, now, onConfigure }: { widget: DesktopWidget; now: Date; onConfigure?: () => void }) {
  const character = useCharactersStore(state => state.characters.find(item => item.id === widget.characterId));
  if (widget.kind === "clock") return <><strong className="widget-number">{now.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false })}</strong><small>{now.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" })}</small></>;
  if (widget.kind === "profile") return character ? <><AvatarView avatar={character.avatar} size={widget.size === "medium" ? 40 : 28} /><strong>{character.name}</strong>{widget.size === "medium" && <small>{character.tagline || "每一天，都想与你分享。"}</small>}</> : <><Icon name="contacts" size={28} /><strong>角色卡</strong><small>还没有选择角色</small>{onConfigure && <button type="button" onClick={onConfigure}>选择角色</button>}</>;
  if (widget.kind === "anniversary") { const days = calendarDayDifference(widget.date ?? "", now);return <><small>{widget.title || "纪念日"}</small>{days===null && onConfigure ? <button onClick={onConfigure}>选择日期</button> : <strong className="widget-number">{days === null ? "选择日期" : days < 0 ? `还有 ${-days} 天` : `${days + 1} 天`}</strong>}</>; }
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();const offset = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7;
  return <><strong>{now.getFullYear()}年 {now.getMonth() + 1}月</strong>{widget.size === "medium" ? <div className="widget-calendar-grid">{["一", "二", "三", "四", "五", "六", "日"].map(day => <small key={day}>{day}</small>)}{Array.from({ length: offset }, (_, i) => <span key={`empty-${i}`} />)}{Array.from({ length: days }, (_, i) => <span key={i} data-today={i + 1 === now.getDate()}>{i + 1}</span>)}</div> : <span className="widget-number">{now.getDate()} 日</span>}</>;
}

export function WidgetManager() {
  const store = useWidgetsStore();const characters = useCharactersStore(state => state.characters);const [notice, setNotice] = useState("");
  const update = (id: string, patch: Partial<DesktopWidget>) => setNotice(store.update(id, patch) ? "已更新" : "位置已占用或超出桌面边界，请先移动其他组件。");
  return <section className="desktop-library" aria-label="小组件管理">
    <div className="widget-add">{(Object.keys(names) as WidgetKind[]).map(kind => <button type="button" key={kind} onClick={() => setNotice(store.add(kind) ? "已添加" : "组件区已满，请先移除或缩小组件。")}>添加{names[kind]}</button>)}</div>
    <p role="status">{notice}</p><WidgetBoard />
    {store.widgets.map(widget => <article key={widget.id} className="desktop-library-row" data-widget-id={widget.id}>
      <strong>{names[widget.kind]}</strong>
      <label className="field"><span>组件尺寸</span><select aria-label={`${names[widget.kind]}尺寸`} value={widget.size} onChange={event => update(widget.id, { size: event.target.value as WidgetSize })}><option value="small">小 · 2×1</option><option value="medium">中 · 2×2</option><option value="wide">宽 · 4×1</option></select></label>
      {widget.kind === "profile" && <label className="field"><span>角色</span><select aria-label="组件角色" value={widget.characterId ?? ""} onChange={event => update(widget.id, { characterId: event.target.value })}><option value="">选择角色</option>{characters.map(character => <option key={character.id} value={character.id}>{character.name}</option>)}</select></label>}
      {widget.kind === "anniversary" && <><label className="field"><span>标题</span><input aria-label="纪念日标题" maxLength={30} value={widget.title ?? ""} onChange={event => update(widget.id, { title: event.target.value })} /></label><label className="field"><span>日期</span><input aria-label="纪念日日期" type="date" value={widget.date ?? ""} onChange={event => update(widget.id, { date: event.target.value })} /></label></>}
      <div>{([[-1, 0, "上移"], [1, 0, "下移"], [0, -1, "左移"], [0, 1, "右移"]] as const).map(([row, col, label]) => <button type="button" key={label} aria-label={`${label}${names[widget.kind]}小组件`} onClick={() => update(widget.id, { row: widget.row + row, col: widget.col + col })}>{label}</button>)}
        <button type="button" aria-label={`移除${names[widget.kind]}小组件`} onClick={() => store.remove(widget.id)}>移除</button></div>
    </article>)}
  </section>;
}
