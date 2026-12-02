import { getApps } from "../apps/registry";
import { AppTileIcon, Icon } from "../core/icons";
import { usePhoneStore } from "../state/phoneStore";
import { useSettingsStore, isApiReady } from "../state/settingsStore";
import { useState } from "react";
import { useDesktopStore, orderedAppIds } from "../state/desktopStore";
import { WidgetBoard, WidgetManager } from "./DesktopWidgets";
import { useSmsStore } from "../state/smsStore";

/** 桌面：应用网格 + 底部 Dock。App 列表完全来自注册表。 */
export function HomeScreen() {
  const openApp = usePhoneStore((s) => s.openApp);
  const savedBadges = usePhoneStore((s) => s.badges);
  const smsUnread = useSmsStore(state => state.messages.filter(message => !message.read).length);
  const badges: Record<string, number> = { ...savedBadges, sms: smsUnread };
  const api = useSettingsStore((s) => s.api);

  const [managing, setManaging] = useState(false);
  const [widgetsEditing, setWidgetsEditing] = useState(false);
  const [page, setPage] = useState(0);
  const desktop = useDesktopStore();
  const registered = getApps();
  const apps = orderedAppIds(registered.map(app => app.id), desktop.order).map(id => registered.find(app => app.id === id)!);
  const dockIds = desktop.dock.filter(id => !desktop.hidden.includes(id) && apps.some(app => app.id === id));
  const visibleApps = apps.filter(app => !dockIds.includes(app.id) && !desktop.hidden.includes(app.id));
  const pageCount = Math.max(1, Math.ceil(visibleApps.length / desktop.pageSize));
  const activePage = Math.min(page, pageCount - 1);
  const gridApps = visibleApps.slice(activePage * desktop.pageSize, (activePage + 1) * desktop.pageSize);
  const dockApps = dockIds
    .map((id) => apps.find((app) => app.id === id))
    .filter((app) => app !== undefined);

  return (
    <div className="home-screen">
      <div className="home-header">
        <div className="home-date">
          {new Date().toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "long" })}
        </div>
        {!isApiReady(api) && (
          <button type="button" className="home-hint" onClick={() => openApp("settings")}>
            <Icon name="settings" size={14} /> 还没配置 AI 服务，点这里去设置
          </button>
        )}
      </div>
      <div className="desktop-controls"><button type="button" className="secondary" onClick={() => { setWidgetsEditing(false); setManaging(!managing); }}>{managing ? "完成整理" : "所有应用与整理"}</button><button type="button" className="secondary" onClick={() => { setManaging(false); setWidgetsEditing(!widgetsEditing); }}>{widgetsEditing ? "完成小组件" : "管理小组件"}</button></div>
      {widgetsEditing ? <WidgetManager /> : managing ? <section className="desktop-library" aria-label="所有应用">
        <label className="field"><span>每页图标</span><select aria-label="每页图标" value={desktop.pageSize} onChange={event => { desktop.setPageSize(Number(event.target.value)); setPage(0); }}><option value={4}>4 个</option><option value={8}>8 个</option><option value={12}>12 个</option></select></label>
        {apps.map((app, index) => <article className="desktop-library-row" key={app.id} data-app-id={app.id}>
          <button type="button" className="secondary" onClick={() => openApp(app.id)}>{app.name}</button>
          <div><button type="button" aria-label={`上移${app.name}`} disabled={index === 0} onClick={() => desktop.move(app.id, -1, apps.map(item => item.id))}>上移</button>
          <button type="button" aria-label={`下移${app.name}`} disabled={index === apps.length - 1} onClick={() => desktop.move(app.id, 1, apps.map(item => item.id))}>下移</button>
          <button type="button" aria-label={`${desktop.hidden.includes(app.id) ? "显示" : "隐藏"}${app.name}`} onClick={() => desktop.toggleHidden(app.id)}>{desktop.hidden.includes(app.id) ? "显示" : "隐藏"}</button>
          <button type="button" aria-label={`${dockIds.includes(app.id) ? "移出Dock" : "加入Dock"}${app.name}`} disabled={!dockIds.includes(app.id) && dockIds.length >= 4} onClick={() => desktop.toggleDock(app.id, apps.map(item => item.id))}>{dockIds.includes(app.id) ? "移出 Dock" : "加入 Dock"}</button></div>
        </article>)}
      </section> : <>
      <div className="home-pages" aria-label="桌面内容">
      <WidgetBoard onConfigure={() => setWidgetsEditing(true)} />
      <div className="home-grid">
        {gridApps.map((app) => (
          <button
            type="button"
            key={app.id}
            className="home-app"
            onClick={() => openApp(app.id)}
            title={app.description ?? app.name}
            aria-label={app.name}
          >
            <span className="home-app-icon">
              <AppTileIcon appId={app.id} emoji={app.icon} />
              {(badges[app.id] ?? 0) > 0 && <span className="home-app-badge">{badges[app.id]}</span>}
            </span>
            <span className="home-app-name">{app.name}</span>
          </button>
        ))}
      </div>
      {pageCount > 1 && <nav className="desktop-pages" aria-label="桌面分页"><button type="button" aria-label="上一页桌面" disabled={activePage === 0} onClick={() => setPage(activePage - 1)}>上一页</button><span>{activePage + 1} / {pageCount}</span><button type="button" aria-label="下一页桌面" disabled={activePage === pageCount - 1} onClick={() => setPage(activePage + 1)}>下一页</button></nav>}
      </div>
      <div className="home-dock">
        {dockApps.map((app) => (
          <button
            type="button"
            key={app.id}
            className="dock-app"
            onClick={() => openApp(app.id)}
            title={app.name}
          >
            <AppTileIcon appId={app.id} emoji={app.icon} size={50} />
            {(badges[app.id] ?? 0) > 0 && <span className="home-app-badge">{badges[app.id]}</span>}
          </button>
        ))}
      </div>
      </>}
    </div>
  );
}
