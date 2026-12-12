/**
 * 统一风格的 SVG 图标集（线性圆角风格，currentColor 跟随文字颜色）
 * + App 渐变磁贴（iOS 式圆角方块，替代各平台渲染不一致的 emoji 图标）。
 * 远程/未知 App 没有磁贴定义时回退 emoji。
 */
import { useId, useState, type ReactNode } from "react";
import type { BeautyPack } from "./beauty-pack";
import { useBeautyStore } from "../state/beautyStore";

export type IconName =
  | "bookmark"
  | "chat"
  | "contacts"
  | "notes"
  | "settings"
  | "store"
  | "moments"
  | "worldbook"
  | "weather"
  | "anniversary"
  | "bell"
  | "lock"
  | "mic"
  | "send"
  | "back"
  | "plus"
  | "search"
  | "image"
  | "heart"
  | "comment"
  | "phone"
  | "phone-off"
  | "trash"
  | "download"
  | "stop"
  | "sparkle"
  | "x"
  | "eye"
  | "volume"
  | "refresh"
  | "globe"
  | "copy"
  | "check"
  | "info"
  | "edit"
  | "home";

const PATHS: Record<IconName, ReactNode> = {
  bookmark: <path d="M6 3h12v18l-6-4-6 4z" />,
  chat: <path d="M21 14.5a2.5 2.5 0 0 1-2.5 2.5H8l-4 4V5.5A2.5 2.5 0 0 1 6.5 3h12A2.5 2.5 0 0 1 21 5.5z" />,
  contacts: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20.5c0-3.9 3.4-6.2 7.5-6.2s7.5 2.3 7.5 6.2" />
    </>
  ),
  notes: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="3" />
      <path d="M9 8h6M9 12h6M9 16h4" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h8M16 7h4M4 12h2M10 12h10M4 17h12M20 17h1" />
      <circle cx="14" cy="7" r="2" />
      <circle cx="8" cy="12" r="2" />
      <circle cx="18" cy="17" r="2" />
    </>
  ),
  store: (
    <>
      <path d="M6 8h12l-1 11.2a2 2 0 0 1-2 1.8H9a2 2 0 0 1-2-1.8z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </>
  ),
  moments: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <circle cx="12" cy="12" r="2.6" />
      <circle cx="12" cy="5.2" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  worldbook: (
    <>
      <path d="M12 6.2C10.4 4.9 8.2 4.2 6 4.2v13.6c2.2 0 4.4.7 6 2 1.6-1.3 3.8-2 6-2V4.2c-2.2 0-4.4.7-6 2z" />
      <path d="M12 6.2v13.6" />
    </>
  ),
  weather: (
    <>
      <circle cx="7.5" cy="7.5" r="2.6" />
      <path d="M7.5 2.8v1.2M2.8 7.5H4M4.2 4.2l.9.9M10.8 4.2l-.9.9" />
      <path d="M18 19.5H7.2a4 4 0 0 1-.7-7.9 5.6 5.6 0 0 1 10.7-1.4 4.5 4.5 0 0 1 .8 9.3z" />
    </>
  ),
  anniversary: (
    <path d="M12 20.3s-7.4-4.6-9.2-8.9A5.2 5.2 0 0 1 12 6.4a5.2 5.2 0 0 1 9.2 5c-1.8 4.3-9.2 8.9-9.2 8.9z" />
  ),
  bell: (
    <>
      <path d="M18 9.2a6 6 0 1 0-12 0c0 6.8-2.4 7.8-2.4 7.8h16.8S18 16 18 9.2z" />
      <path d="M10.2 20.3a2 2 0 0 0 3.6 0" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  mic: (
    <>
      <path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z" />
      <path d="M6 11a6 6 0 0 0 12 0M12 17v4" />
    </>
  ),
  send: (
    <>
      <path d="M21.5 2.5 10.8 13.2" />
      <path d="M21.5 2.5 15 21l-4.2-7.8L3 9z" />
    </>
  ),
  back: <path d="M14.5 4.5 7 12l7.5 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20.5 20.5 16.2 16.2" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="3" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="M4.5 17.5 9 13l3.5 3.5 3-3 4 4" />
    </>
  ),
  heart: (
    <path d="M12 20.3s-7.4-4.6-9.2-8.9A5.2 5.2 0 0 1 12 6.4a5.2 5.2 0 0 1 9.2 5c-1.8 4.3-9.2 8.9-9.2 8.9z" />
  ),
  comment: (
    <path d="M21 14.5a2.5 2.5 0 0 1-2.5 2.5H9l-4 4V5.5A2.5 2.5 0 0 1 7.5 3h11A2.5 2.5 0 0 1 21 5.5z" />
  ),
  phone: (
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8 10a16 16 0 0 0 6 6l1.3-1.4a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z" />
  ),
  "phone-off": (
    <>
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8 10a16 16 0 0 0 6 6l1.3-1.4a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z" />
      <path d="M2.5 2.5 21.5 21.5" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16" />
      <path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2" />
      <path d="M6.5 7l.8 12a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.8-12" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v11" />
      <path d="M7 10.5 12 15.5 17 10.5" />
      <path d="M5 19.5h14" />
    </>
  ),
  stop: <rect x="7" y="7" width="10" height="10" rx="2" />,
  sparkle: (
    <>
      <path d="M12 3.5 13.7 9l5.5 1.7-5.5 1.7L12 18l-1.7-5.6L4.8 10.7 10.3 9z" />
      <path d="M18.8 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" />
    </>
  ),
  x: <path d="M6 6l12 12M18 6 6 18" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" />
      <path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.5 7.5 0 0 1 0 10.4" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.3-5.6L21 9.2" />
      <path d="M21 4v5.2h-5.2" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c2.6 2.3 4 5.2 4 8.5s-1.4 6.2-4 8.5c-2.6-2.3-4-5.2-4-8.5s1.4-6.2 4-8.5z" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11.5" height="11.5" rx="2" />
      <path d="M5.5 14.5h-1A1.5 1.5 0 0 1 3 13V4a1.5 1.5 0 0 1 1.5-1.5H13A1.5 1.5 0 0 1 14.5 4v1" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 7.8h.01" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z" />
      <path d="M14.5 6.5l3 3" />
    </>
  ),
  home: (
    <>
      <path d="M4.5 10.5 12 4l7.5 6.5" />
      <path d="M6.5 9.7V20h11V9.7" />
      <path d="M10 20v-5.5h4V20" />
    </>
  ),
};

export function Icon({
  name,
  size = 20,
  strokeWidth = 1.8,
  className,
  style,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

/* ---------------- App 渐变磁贴 ---------------- */

interface TileDef {
  icon: IconName;
  from: string;
  to: string;
}

/** 内置 App 的磁贴渐变（亮→深 135°，粉系调和的柔和配色）；远程/未知 App 回退 emoji */
const APP_TILES: Record<string, TileDef> = {
  reverse: { icon: "eye", from: "#fafafa", to: "#e5e7eb" },
  inspect: { icon: "eye", from: "#fafafa", to: "#e5e7eb" },
  diary: { icon: "edit", from: "#fafafa", to: "#e5e7eb" },
  music: { icon: "volume", from: "#fafafa", to: "#e5e7eb" },
  story: { icon: "worldbook", from: "#fafafa", to: "#e5e7eb" },
  health: { icon: "heart", from: "#fafafa", to: "#e5e7eb" },
  food: { icon: "store", from: "#fafafa", to: "#e5e7eb" },
  shop: { icon: "store", from: "#fafafa", to: "#e5e7eb" },
  accounting: { icon: "notes", from: "#fafafa", to: "#e5e7eb" },
  alipay: { icon: "refresh", from: "#fafafa", to: "#e5e7eb" },
  wallet: { icon: "store", from: "#fafafa", to: "#e5e7eb" },
  couple: { icon: "heart", from: "#fafafa", to: "#e5e7eb" },
  xiaohongshu: { icon: "notes", from: "#fafafa", to: "#e5e7eb" },
  weibo: { icon: "eye", from: "#fafafa", to: "#e5e7eb" },
  kakaotalk: { icon: "chat", from: "#fafafa", to: "#e5e7eb" },
  instagram: { icon: "image", from: "#fafafa", to: "#e5e7eb" },
  twitter: { icon: "x", from: "#fafafa", to: "#e5e7eb" },
  sms: { icon: "comment", from: "#f8f9fb", to: "#e8ebef" },
  chat: { icon: "chat", from: "#8aa8ff", to: "#5f7df2" },
  contacts: { icon: "contacts", from: "#7fdcc2", to: "#3fbd97" },
  notes: { icon: "notes", from: "#ffdd9a", to: "#f6ad55" },
  settings: { icon: "settings", from: "#c3b9d4", to: "#9d92b8" },
  store: { icon: "store", from: "#c9a9ff", to: "#9a6df0" },
  moments: { icon: "moments", from: "#ff9db9", to: "#f2608f" },
  worldbook: { icon: "worldbook", from: "#aee6a3", to: "#69bf74" },
  weather: { icon: "weather", from: "#96d9f9", to: "#54b5e3" },
  anniversary: { icon: "anniversary", from: "#ffb49c", to: "#f57f5a" },
};

const pastel:Record<string,string>={
  chat:"#ef779d",contacts:"#a593d8",settings:"#8299c5",store:"#aa84dd",
  worldbook:"#9282d6",moments:"#f18bad",notes:"#f4a16e",sms:"#61b5a4",
  music:"#e67dab",diary:"#b188cf",wallet:"#8a9fdb",twitter:"#5c708e",
  story:"#ac80bd",shop:"#ec9767",health:"#ea798e",food:"#e8a14d",accounting:"#619b92",
  xiaohongshu:"#e57082",alipay:"#609bde",instagram:"#c978ab",kakaotalk:"#c59247",couple:"#ea749d",weather:"#74a5df",anniversary:"#db8198",
  weibo:"#d8795c",inspect:"#659ea6",reverse:"#9c8bbf"
};
function sweetArt(id:string,key:string,accent:string,size:number){
  const fill='url(#'+key+'-gel)',pearl='url(#'+key+'-pearl)';
  const heart=<path d="M0 5C-18-5-5-12 0-6C5-12 18-5 0 5" fill="#fffcf9"/>;
  let art:ReactNode;
  switch(id){
    case "chat":art=<><path d="M31 9C13 9 4 19 4 32c0 7 4 13 10 17l-2 9 13-5C45 57 60 45 60 31S47 9 31 9Z" fill={fill}/><path d="M12 26Q16 16 29 15" fill="none" stroke="#fffd" strokeWidth="3" strokeLinecap="round"/><g transform="translate(32 34) scale(1.27)">{heart}</g></>;break;
    case "contacts":art=<><circle cx="42" cy="21" r="11" fill="#e7b4d8"/><rect x="27" y="34" width="33" height="20" rx="10" fill="#efc4df"/><circle cx="24" cy="19" r="13" fill={fill}/><path d="M4 49C6 28 42 28 45 49Q46 58 36 58H13Q3 58 4 49Z" fill={fill}/><g transform="translate(46 45) scale(.78)">{heart}</g></>;break;
    case "settings":art=<><g fill={fill}>{Array.from({length:8},(_,i)=><rect key={i} x="26" y="3" width="12" height="20" rx="5" transform={`rotate(${45*i} 32 32)`}/>)}</g><circle cx="32" cy="32" r="23" fill={fill}/><circle cx="32" cy="32" r="14" fill={pearl}/><circle cx="32" cy="32" r="9" fill={fill}/><circle cx="29" cy="29" r="3" fill="#fffc"/></>;break;
    case "worldbook":art=<><path d="M3 13q14-4 29 4 14-8 29-4v39q-17-4-29 3-12-7-29-3Z" fill={fill}/><path d="M7 9q12-3 24 5v36Q19 43 7 46ZM57 9q-12-3-24 5v36q12-7 24-4Z" fill={pearl} stroke="#bfafe4" strokeWidth="1.5"/><path d="M13 18q7 0 12 3m-12 5q7 0 12 3m-12 5 9 2" fill="none" stroke="#baa4e2" strokeWidth="2.6" strokeLinecap="round"/><path d="M40 10 50 8v23l-5-5-5 6Z" fill="#f599b2"/></>;break;
    case "moments":art=<>{Array.from({length:5},(_,i)=><ellipse key={i} cx="32" cy="19" rx="12" ry="16" fill={fill} transform={`rotate(${i*72} 32 32)`}/>)}
      <circle cx="32" cy="32" r="10.5" fill="#fff4cd"/><circle cx="32" cy="32" r="8" fill="#ffd380"/><ellipse cx="30" cy="29" rx="4" ry="2.5" fill="#fff9"/></>;break;
    case "notes":art=<g transform="rotate(-7 32 32)"><rect x="9" y="9" width="46" height="50" rx="9" fill={fill}/><rect x="12" y="13" width="40" height="42" rx="6" fill="#fffbef"/><path d="M21 6v10m11-10v10M43 6v10" stroke="#c77e5d" strokeWidth="4" strokeLinecap="round"/><path d="M20 26h22M20 34h15M20 42h10" stroke={accent} strokeWidth="3" strokeLinecap="round"/><path d="M39 46 54 26l6 5-16 19-8 3Z" fill="#ea90a3"/><path d="m36 53 3-7 5 4Z" fill="#c27d63"/></g>;break;
    case "store":art=<><path d="M20 24V16a12 12 0 0124 0v8" fill="none" stroke={accent} strokeWidth="5"/><path d="M11 18h42l5 32q0 8-8 8H14q-8 0-8-8Z" fill={fill}/><path d="M31 24q2 12 14 14-12 2-14 14-2-12-14-14 12-2 14-14" fill="#fff"/><path d="M48 12q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9" fill="#ffdf8e"/></>;break;
    default:return null;
  }
  return <svg className="gel-glyph" aria-hidden="true" viewBox="0 0 64 64" width={size*.72} height={size*.72}>
    <defs>
      <radialGradient id={key+"-gel"} cx=".36" cy=".22" r=".8"><stop stopColor="white"/><stop offset=".38" stopColor={accent} stopOpacity=".68"/><stop offset="1" stopColor={accent}/></radialGradient>
      <linearGradient id={key+"-pearl"} x2=".3" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#f3ecff"/></linearGradient>
    </defs>{art}
  </svg>;
}

const tileArt: Record<string,ReactNode> = {
  twitter:<path d="M3 3h5l13 18h-5ZM3 21l7.5-8.5M14 9l6-6"/>,
  instagram:<><rect x="2.8" y="2.8" width="18.4" height="18.4" rx="5.5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.6" cy="6.6" r=".65"/></>,
  wallet:<><rect x="2" y="6" width="20" height="15" rx="3"/><path d="M4 6l13-4v4m5 5h-6a2.5 2.5 0 000 5h6"/></>,
  food:<path d="M2 12h20c-2 12-18 12-20 0ZM7 3q-2 2 0 5m5-5q-2 2 0 5m5-5q-2 2 0 5"/>,
  music:<><path d="M9 17V5l12-3v12M9 9l12-3"/><ellipse cx="5.5" cy="18" rx="3.5" ry="2.6" fill="currentColor"/><ellipse cx="17.5" cy="15" rx="3.5" ry="2.6" fill="currentColor"/></>,
  health:<path d="M3 12h5l2-5 4 10 2-5h5M12 22C-9 8 6-3 12 6c6-9 21 2 0 16Z"/>,
  story:<path d="M3 3h7v6H3zM14 15h7v6h-7zM6 9v9h8M6 13h11V7m-3 3 3-3 3 3"/>,
  accounting:<><rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 7h8m-8 5h.5m3.5 0h.5m3.5 0h.5M8 17h.5m3.5 0h.5m3.5 0h.5"/></>,
  ...Object.fromEntries(Object.entries({shop:"淘",alipay:"支",xiaohongshu:"小红书",kakaotalk:"TALK",weibo:"微"}).map(([id,t])=>[id,<text key={id} x="12" y="12.5" dominantBaseline="central" textAnchor="middle" fill="currentColor" fontSize={t.length===1?19:t.length===3?8:7.5} stroke="none" fontWeight="800">{t}</text>]))
};

export function AppTileIcon({ appId, emoji, size = 56, preview }: { appId: string; emoji: string; size?: number; preview?: BeautyPack }) {
  const uid=useId().replace(/:/g,"");
  const saved=useBeautyStore(state=>state.active);
  const pack=preview??saved;
  const custom=pack && Object.hasOwn(pack.icons,appId)?pack.icons[appId]:undefined;const [failed, setFailed] = useState<string>();
  if (custom && custom !== failed) return <span className="app-tile" style={{ width: size, height: size }}><img className="beauty-app-icon" src={custom} alt="" onError={() => setFailed(custom)} /></span>;
  const tile = APP_TILES[appId];
  const accent = pastel[appId] ?? "#987bc9";
  if (!tile) {
    return (
      <span className="app-tile app-tile-fallback" style={{ width: size, height: size }}>
        <span style={{ fontSize: Math.round(size * 0.46), lineHeight: 1 }}>{emoji}</span>
      </span>
    );
  }
  return (
    <span
      className="app-tile gel-tile"
      data-icon={appId} data-finish={pack?.iconStyle??"gel"}
      style={{
        color:accent,
        width: size,
        height: size,
        backgroundImage: `linear-gradient(150deg, #fffffff5 5%, #ffffffbd 48%, ${accent}29)`,
      }}
    >
      {sweetArt(appId,uid,accent,size) ?? (tileArt[appId] ? <svg aria-hidden="true" className="app-tile-glyph" width={size*.56} height={size*.56} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">{tileArt[appId]}</svg> : <Icon name={tile.icon} size={Math.round(size * 0.54)} strokeWidth={1.9} className="app-tile-glyph" />)}
    </span>
  );
}
