import { useEffect, useRef, useState } from "react";
import { EXTENSIONS, installApp, installRemoteApp, uninstallApp, isReservedAppId } from "../extensions";
import type { CatalogApp } from "../catalog";
import { parseAppCatalog } from "../catalog";
import { useAppManagerStore } from "../../state/appManagerStore";
import { usePhoneStore } from "../../state/phoneStore";
import "../../styles/store.css";
import { Icon, AppTileIcon } from "../../core/icons";
import { bus } from "../../core/events";
import type { AppProps } from "../types";

const CATEGORY_LABELS: Record<string, string> = {
  system: "系统",
  social: "社交",
  tools: "工具",
  media: "媒体",
  game: "游戏",
};

/** 应用商店：浏览扩展应用，安装上桌面、卸载下架；也支持从远程目录装第三方 App。 */
export default function StoreApp(_props: AppProps) {
  const installed=useAppManagerStore(state=>state.installed);const remote=useAppManagerStore(state=>state.remote);const [tab,setTab]=useState("apps");const [category,setCategory]=useState("all");const [query,setQuery]=useState("");const [selected,select]=useState<string>();const [catalog,setCatalog]=useState(false);
  const entries=Object.values(EXTENSIONS).sort((a,b)=>(a.manifest.order??100)-(b.manifest.order??100));const categories=[...new Set(entries.map(item=>item.manifest.category))].filter(Boolean);
  const scroller=useRef<HTMLElement>(null);useEffect(()=>{scroller.current?.scrollTo(0,0);},[selected,catalog,tab,category]);
  const remoteVisible=Object.entries(remote).filter(([,info])=>(category==="all"||(info.category??"tools")===category)&&(info.name+(info.description??"")).toLowerCase().includes(query.toLowerCase()));
  const chosen=entries.find(item=>item.manifest.id===selected);const installedChosen=selected?installed.includes(selected):false;
  const visible=entries.filter(item=>(tab!=="installed"||installed.includes(item.manifest.id))&&(category==="all"||item.manifest.category===category)&&(item.manifest.name+item.blurb).toLowerCase().includes(query.toLowerCase()));
  function back(){if(chosen)select(undefined);else if(catalog)setCatalog(false);else usePhoneStore.getState().goHome();}
  return <div className="store-native"><header className="store-navigation"><button aria-label={chosen||catalog?"返回应用列表":"返回桌面"} onClick={back}><Icon name="back" size={22}/>{chosen||catalog?"应用":"桌面"}</button><strong>{chosen?"应用详情":catalog?"扩展目录":""}</strong><button aria-label="远程目录" onClick={()=>{setCatalog(true);select(undefined);}}><Icon name="settings" size={21}/></button></header><main className="store-content" ref={scroller}>{catalog?<><p className="store-native-hint">有自己的扩展目录时，可以在这里添加。</p><RemoteCatalog installedRemote={remote}/></>:chosen?<section className="store-detail" data-app-id={chosen.manifest.id}><div className="store-detail-hero"><AppTileIcon appId={chosen.manifest.id} emoji={chosen.manifest.icon} size={80}/><span><h1>{chosen.manifest.name}</h1><p>{chosen.manifest.description}</p>{installedChosen?<button className="store-native-primary" onClick={()=>usePhoneStore.getState().openApp(chosen.manifest.id)}>打开</button>:<button className="store-native-primary" onClick={()=>runInstall(chosen)}>安装</button>}</span></div><div className="store-detail-facts"><span><small>分类</small><b>{CATEGORY_LABELS[chosen.manifest.category??"tools"]??"工具"}</b></span><span><small>版本</small><b>{chosen.manifest.version}</b></span><span><small>运行方式</small><b>浏览器内</b></span></div><h2>关于这个应用</h2><p>{chosen.blurb}</p>{installedChosen&&<button className="store-native-remove" onClick={()=>runUninstall(chosen.manifest.id,chosen.manifest.name)}>卸载应用</button>}<small className="store-native-hint">卸载保留数据，重新安装即可继续使用。</small></section>:<><h1 className="store-native-heading">{tab==="installed"?"我的应用":"应用"}</h1><label className="store-native-search"><Icon name="search" size={18}/><input aria-label="搜索应用" placeholder="游戏、社交、生活工具" value={query} onChange={e=>setQuery(e.target.value)}/></label>{tab==="apps"&&!query&&<section className="store-featured"><small>随心选择 · 按需安装</small><h2>装进你喜欢的日常。</h2><p>让小手机，慢慢变成你的样子。</p></section>}<nav className="store-categories"><button aria-pressed={category==="all"} onClick={()=>setCategory("all")}>全部</button>{categories.map(id=><button key={id} aria-pressed={category===id} onClick={()=>setCategory(id??"all")}>{CATEGORY_LABELS[id??"tools"]??id}</button>)}</nav><section className="store-native-list">{visible.map(def=><StoreRow key={def.manifest.id} def={def} installed={installed.includes(def.manifest.id)} onOpen={()=>select(def.manifest.id)} onInstall={()=>runInstall(def)} onUninstall={()=>runUninstall(def.manifest.id,def.manifest.name)}/>)}{remoteVisible.map(([id,info])=><StoreRow key={id} def={{manifest:{id,...info},blurb:info.description??"扩展应用"}} installed onOpen={()=>usePhoneStore.getState().openApp(id)} onUninstall={()=>runUninstall(id,info.name)}/>)}{!visible.length&&!remoteVisible.length&&<div className="store-native-empty">{query?"没有找到应用":"这个分类还没有应用"}</div>}</section><p className="store-native-hint store-native-foot">卸载不会删除应用数据，随时可以装回来。</p></>}</main>{!chosen&&!catalog&&<nav className="store-native-tabs"><button aria-current={tab==="apps"?"page":undefined} onClick={()=>{setTab("apps");setCategory("all");setQuery("");}}><Icon name="store" size={24}/>应用</button><button aria-current={tab==="installed"?"page":undefined} onClick={()=>{setTab("installed");setCategory("all");setQuery("");}}><Icon name="download" size={24}/>已安装</button></nav>}</div>;
}

function runInstall(def: (typeof EXTENSIONS)[string]) {
  const ok = installApp(def.manifest.id);
  bus.emit("notify", {
    appId: "store",
    title: ok ? `已安装「${def.manifest.name}」` : `安装失败：${def.manifest.name}`,
    body: ok ? "图标已放到桌面" : "这个应用不在货架上",
  });
}

function runUninstall(id: string, name: string) {
  const yes = window.confirm(`卸载「${name}」？\n图标会从桌面消失，数据保留，重新安装可恢复。`);
  if (!yes) return;
  uninstallApp(id);
  bus.emit("notify", { appId: "store", title: `已卸载「${name}」`, body: "数据保留，随时可以装回来" });
}

/** 远程目录：填一个目录 JSON 地址，加载后可安装第三方 App（ESM 入口，需对方开 CORS） */
function RemoteCatalog({ installedRemote }: { installedRemote: Record<string, unknown> }) {
  const catalogUrl = useAppManagerStore((s) => s.catalogUrl);
  const [url, setUrl] = useState(catalogUrl);
  const [apps, setApps] = useState<CatalogApp[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function load(target: string, silent = false) {
    const trimmed = target.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setMessage("");
    useAppManagerStore.getState().setCatalogUrl(trimmed);
    try {
      const response = await fetch(trimmed, { cache: "no-store" });
      if (!response.ok) throw new Error(`目录服务返回 ${response.status}`);
      const parsed = parseAppCatalog(await response.text());
      setApps(parsed);
      if (parsed.length === 0) setMessage("目录是空的");
    } catch (error) {
      setApps(null);
      const text = error instanceof Error ? error.message : String(error);
      if (!silent) setMessage(text.slice(0, 80));
    } finally {
      setLoading(false);
    }
  }

  // 打开商店时如果保存过目录地址，自动刷新一次（离线静默）
  useEffect(() => {
    if (catalogUrl) void load(catalogUrl, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogUrl]);

  function installRemote(app: CatalogApp) {
    if (isReservedAppId(app.id)) {
      bus.emit("notify", { kind: "error", appId: "store", title: `「${app.id}」与已有应用冲突` });
      return;
    }
    const ok = installRemoteApp(app);
    bus.emit("notify", {
      appId: "store",
      title: ok ? `已安装「${app.name}」` : `安装失败：${app.name}`,
      body: ok ? "图标已放到桌面" : "远程应用注册失败",
    });
  }

  return (
    <div className="store-section">
      <div className="store-section-title">远程目录</div>
      <div className="catalog-row">
        <input
          value={url}
          placeholder="https://example.com/purin-catalog.json"
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void load(url);
          }}
        />
        <button type="button" className="secondary" disabled={loading || !url.trim()} onClick={() => void load(url)}>
          {loading ? "加载中…" : "加载"}
        </button>
      </div>
      {message && <div className="catalog-message">{message}</div>}
      {apps && apps.length > 0 && (
        <ul className="catalog-list">
          {apps.map((app) => {
            const taken = isReservedAppId(app.id);
            return (
              <li key={app.id} className="store-row">
                <AppTileIcon appId={app.id} emoji={app.icon} size={40} />
                <div className="store-row-main">
                  <div className="store-row-name">
                    {app.name}
                    <span className="store-row-meta">v{app.version}</span>
                    <span className="store-row-meta">{CATEGORY_LABELS[app.category] ?? "工具"}</span>
                  </div>
                  <div className="store-row-blurb">{app.blurb}</div>
                </div>
                {installedRemote[app.id] ? (
                  <span className="store-row-meta">已安装</span>
                ) : taken ? (
                  <span className="store-row-meta">id 冲突</span>
                ) : (
                  <button type="button" className="store-btn" onClick={() => installRemote(app)}>
                    安装
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="store-foot">远程 App 是第三方网页模块，只装你信任的目录。</div>
    </div>
  );
}

function StoreRow({
  def,
  installed,
  onInstall,
  onUninstall,
  onOpen,
}: {
  def: { manifest: { id: string; name: string; icon: string; version: string; category?: string }; blurb: string };
  installed: boolean;
  onInstall?: () => void;
  onUninstall?: () => void;
  onOpen?: () => void;
}) {
  const m = def.manifest;
  return (
    <div className="store-row" data-app-id={m.id}>
      <AppTileIcon appId={m.id} emoji={m.icon} size={40} />
      <button type="button" className="store-row-main" onClick={onOpen}>
        <div className="store-row-name">
          {m.name}
          <span className="store-row-meta">v{m.version}</span>
          <span className="store-row-meta">{CATEGORY_LABELS[m.category ?? "tools"] ?? "工具"}</span>
        </div>
        <div className="store-row-blurb">{def.blurb}</div>
      </button>
      {installed ? (
        <button type="button" className="store-btn store-btn-remove" onClick={onUninstall}>
          卸载
        </button>
      ) : (
        <button type="button" className="store-btn" onClick={onInstall}>
          安装
        </button>
      )}
    </div>
  );
}
