import { lazy, type ComponentType } from "react";
import type { AppManifest, AppProps } from "./types";
import { registerApp, unregisterApp, getApp } from "./registry";
import { useAppManagerStore } from "../state/appManagerStore";
import { usePhoneStore } from "../state/phoneStore";
import type { CatalogApp } from "./catalog";

/**
 * 扩展应用目录（应用商店的货架）。
 * 「安装」= 把组件（懒加载包装）注册进 App 注册表 → 桌面立刻出现图标；
 * 「卸载」= 反注册 + 清角标 + 若正处于该应用则回桌面。应用数据保留，重装即恢复。
 *
 * 本地目录编译进包（代码分块按需下载，不装不加载）；
 * 远程目录（catalog.ts）在运行时从任意 HTTPS 加载 ESM 入口，安装协议一致。
 */
export interface ExtensionDef {
  /** 商店页展示的信息（与 AppManifest 一致，去掉 component） */
  manifest: Omit<AppManifest, "component">;
  /** 商店页的一句卖点文案 */
  blurb: string;
  /** 动态 import：只有安装并打开时才会加载对应代码块 */
  load: () => Promise<{ default: ComponentType<AppProps> }>;
}

export const EXTENSIONS: Record<string, ExtensionDef> = {
  reverse: {
    manifest: { id: "reverse", chrome: "fullscreen", name: "反查手机", icon: "⌕", version: "0.1.0", description: "按授权分享虚拟记录", category: "tools", order: 40 },
    blurb: "明确选择角色可见的虚拟内容，随时撤销。",
    load: () => import("./inspect/ReverseApp"),
  },
  inspect: {
    manifest: { id: "inspect", chrome: "fullscreen", name: "查手机", icon: "⌕", version: "0.1.0", description: "查看虚构角色已有记录", category: "tools", order: 39 },
    blurb: "按角色和世界查阅虚拟短信、社交、订单与日记。",
    load: () => import("./inspect/InspectApp"),
  },
  diary: {
    manifest: { id: "diary", chrome: "fullscreen", name: "日记", icon: "▤", version: "0.1.0", description: "按日期记录生活", category: "tools", order: 38 },
    blurb: "手写或依据已发生事件生成草稿，编辑后保存。",
    load: () => import("./diary/DiaryApp"),
  },
  music: {
    manifest: { id: "music", chrome: "fullscreen", name: "音乐", icon: "♪", version: "0.1.0", description: "本地音乐与一起听", category: "media", order: 37 },
    blurb: "本地音频、播放列表与角色一起听。",
    load: () => import("./music/MusicApp"),
  },
  story: {
    manifest: { id: "story", chrome: "fullscreen", name: "主线剧情", icon: "▤", version: "0.1.0", description: "剧情编辑、存档与分支", category: "game", order: 36 },
    blurb: "创建场景选择、绑定世界书，保存进度并探索不同分支。",
    load: () => import("./story/StoryApp"),
  },
  health: {
    manifest: { id: "health", chrome: "fullscreen", name: "健康", icon: "♡", version: "0.1.0", description: "主动填写生活记录", category: "tools", order: 34 },
    blurb: "饮水、睡眠、运动与饮食，周期记录可选。",
    load: () => import("./health/HealthApp"),
  },
  food: {
    manifest: { id: "food", chrome: "fullscreen", name: "外卖", icon: "♧", version: "0.1.0", description: "虚拟选餐与配送", category: "tools", order: 33 },
    blurb: "商家选餐、虚拟支付、备餐配送和退款。",
    load: () => import("./shop/FoodApp"),
  },
  shop: {
    manifest: { id: "shop", chrome: "fullscreen", name: "淘宝", icon: "淘", version: "0.1.0", description: "虚拟商品与订单", category: "tools", order: 32 },
    blurb: "购物车、虚拟支付、模拟物流与退款，接入统一钱包。",
    load: () => import("./shop/ShopApp"),
  },
  accounting: {
    manifest: { id: "accounting", chrome: "fullscreen", name: "记账", icon: "▦", version: "0.1.0", description: "月度收支与分类账本", category: "tools", order: 31 },
    blurb: "手工记账、自动关联钱包、分类编辑与月度汇总。",
    load: () => import("./wallet/AccountingApp"),
  },
  alipay: {
    manifest: { id: "alipay", chrome: "fullscreen", name: "支付宝", icon: "支", version: "0.1.0", description: "虚拟转账与收款", category: "tools", order: 30 },
    blurb: "模拟转账、收款与退款，共用钱包；不接真实资金。",
    load: () => import("./wallet/PaymentApp"),
  },
  wallet: {
    manifest: { id: "wallet", chrome: "fullscreen", name: "钱包", icon: "▱", version: "0.1.0", description: "虚拟余额与统一流水", category: "tools", order: 29 },
    blurb: "虚拟收支、可追溯流水与撤销，不涉及真实资金。",
    load: () => import("./wallet/WalletApp"),
  },
  couple: {
    manifest: { id: "couple", chrome: "fullscreen", name: "情侣空间", icon: "♡", version: "0.1.0", description: "纪念日、留言与共同相册", category: "social", order: 28 },
    blurb: "每个角色独立的纪念日、留言、愿望清单和本地相册。",
    load: () => import("./anniversary/CoupleApp"),
  },
  xiaohongshu: {
    manifest: { id: "xiaohongshu", chrome: "fullscreen", name: "小红书", icon: "▤", version: "0.1.0", description: "生活笔记与收藏", category: "social", order: 27 },
    blurb: "可选的生活笔记、图文发现、收藏和评论。",
    load: () => import("./social/RedbookApp"),
  },
  weibo: {
    manifest: { id: "weibo", chrome: "fullscreen", name: "微博", icon: "◉", version: "0.1.0", description: "日常话题与角色动态", category: "social", order: 26 },
    blurb: "可选的话题广场、评论和转发，独立保存世界内微博。",
    load: () => import("./social/WeiboApp"),
  },
  kakaotalk: {
    manifest: { id: "kakaotalk", chrome: "fullscreen", name: "KakaoTalk", icon: "◌", version: "0.1.0", description: "共享会话的 Talk 视图", category: "social", order: 25 },
    blurb: "可选的 Talk 聊天外观，同一角色的历史和记忆保持一致。",
    load: () => import("./chat/KakaoApp"),
  },
  instagram: {
    manifest: { id: "instagram", chrome: "fullscreen", name: "Instagram", icon: "▣", version: "0.1.0", description: "角色图文相册", category: "social", order: 24 },
    blurb: "可选的图文网格、评论与个人相册，图片本地保存。",
    load: () => import("./social/InstagramApp"),
  },
  twitter: {
    manifest: { id: "twitter", name: "推特", chrome: "fullscreen", icon: "X", version: "0.1.0", description: "角色的公开时间线", category: "social", order: 23 },
    blurb: "发布、回复、关注和转发，记录同一世界的日常。",
    load: () => import("./social/TwitterApp"),
  },
  sms: {
    manifest: { id: "sms", name: "短信", chrome: "fullscreen", icon: "✉", version: "0.1.0", description: "独立短信与共同记忆", category: "social", order: 22 },
    blurb: "角色短信、未读收件箱，与聊天共享已发生的共同事件。",
    load: () => import("./sms/MessagesApp"),
  },
  moments: {
    manifest: {
      id: "moments",
      chrome: "fullscreen",
      name: "朋友圈",
      icon: "🌟",
      version: "0.1.0",
      description: "角色们的动态：点赞、评论",
      category: "social",
      order: 40,
    },
    blurb: "角色会自己发动态，你能点赞、评论，也发你自己的近况。",
    load: () => import("./moments/MomentsApp"),
  },
  notes: {
    manifest: {
      id: "notes",
      chrome: "fullscreen",
      name: "便签",
      icon: "📝",
      version: "0.1.0",
      description: "随手记",
      category: "tools",
      order: 30,
    },
    blurb: "最轻的备忘录，也是写自己 App 时的参考模板。",
    load: () => import("./notes/NotesApp"),
  },
  worldbook: {
    manifest: {
      id: "worldbook",
      chrome: "fullscreen",
      name: "世界书",
      icon: "📖",
      version: "0.1.0",
      description: "给角色挂载背景知识库",
      category: "tools",
      order: 35,
    },
    blurb: "常驻/关键词/正则触发的背景设定库，让角色懂你们的小世界。",
    load: () => import("./worldbook/WorldbookApp"),
  },
  weather: {
    manifest: {
      id: "weather",
      chrome: "fullscreen",
      name: "天气",
      icon: "🌤",
      version: "0.1.0",
      description: "实时天气与七日预报",
      category: "tools",
      order: 25,
    },
    blurb: "真实天气（open-meteo，无需注册），选个城市就能看温度和风。",
    load: () => import("./weather/WeatherApp"),
  },
  anniversary: {
    manifest: {
      id: "anniversary",
      chrome: "fullscreen",
      name: "纪念日",
      icon: "💞",
      version: "0.1.0",
      description: "在一起第几天了",
      category: "tools",
      order: 26,
    },
    blurb: "记录每个开始的日子：第 N 天、下一个周年还有多远。",
    load: () => import("./anniversary/AnniversaryApp"),
  },
};

/** 把一个扩展注册进系统（懒加载组件，首次打开才拉代码块） */
export function registerExtension(id: string): boolean {
  const def = EXTENSIONS[id];
  if (!def) return false;
  const manifest: AppManifest = {
    ...def.manifest,
    component: lazy(def.load) as unknown as ComponentType<AppProps>,
  };
  registerApp(manifest);
  return true;
}

/** 远程应用的动态 import 缓存（同 id 重复安装不重复请求模块） */
const remoteLoaders = new Map<string, () => Promise<{ default: ComponentType<AppProps> }>>();

/** 这个 id 是否已被占用（内置/本地货架/已注册的远程应用）——远程应用不允许覆盖 */
export function isReservedAppId(id: string): boolean {
  return Boolean(EXTENSIONS[id]) || Boolean(getApp(id));
}

/** 注册一个远程应用（入口是运行时的 ESM URL；首次打开才加载） */
export function registerRemoteApp(id: string, url: string, manifest: Omit<AppManifest, "component" | "id">): boolean {
  if (!id || !/^https?:\/\//.test(url)) return false;
  let loader = remoteLoaders.get(id);
  if (!loader) {
    loader = () => import(/* @vite-ignore */ url);
    remoteLoaders.set(id, loader);
  }
  registerApp({
    ...manifest,
    id,
    component: lazy(loader) as unknown as ComponentType<AppProps>,
  });
  return true;
}

/** 启动时按持久化的安装列表装回全部扩展（本地 + 远程） */
export function registerInstalledExtensions(): void {
  const manager = useAppManagerStore.getState();
  for (const id of manager.installed) {
    if (EXTENSIONS[id]) registerExtension(id);
  }
  for (const [id, info] of Object.entries(manager.remote)) {
    registerRemoteApp(id, info.url, {
      name: info.name,
      icon: info.icon,
      version: info.version,
      description: info.description,
      category: (info.category as AppManifest["category"]) ?? "tools",
      order: info.order ?? 100,
    });
  }
}

/** 安装：注册 + 记录（幂等；未上架 id 返回 false） */
export function installApp(id: string): boolean {
  if (!EXTENSIONS[id]) return false;
  if (useAppManagerStore.getState().installed.includes(id)) return false;
  if (!registerExtension(id)) return false;
  useAppManagerStore.getState().install(id);
  return true;
}

/** 安装一个远程目录应用：校验 id 不与本地冲突，注册 + 记录入口与清单快照 */
export function installRemoteApp(app: CatalogApp): boolean {
  if (EXTENSIONS[app.id]) return false; // 不允许覆盖本地货架
  if (getApp(app.id)) return false; // 已注册（含重复安装）
  const ok = registerRemoteApp(app.id, app.url, {
    name: app.name,
    icon: app.icon,
    version: app.version,
    description: app.description,
    category: app.category,
    order: app.order,
  });
  if (!ok) return false;
  useAppManagerStore.getState().addRemote(app.id, {
    url: app.url,
    name: app.name,
    icon: app.icon,
    version: app.version,
    description: app.description,
    category: app.category,
    order: app.order,
  });
  return true;
}

/** 卸载（本地与远程通用）：反注册 + 清记录 + 清角标；若正打开该应用则回桌面。数据保留，重装可恢复。 */
export function uninstallApp(id: string): void {
  unregisterApp(id);
  const manager = useAppManagerStore.getState();
  manager.uninstall(id);
  if (manager.remote[id]) manager.removeRemote(id);
  const phone = usePhoneStore.getState();
  if (phone.badges[id]) {
    usePhoneStore.setState((state) => {
      const badges = { ...state.badges };
      delete badges[id];
      return { badges };
    });
  }
  if (phone.activeAppId === id) phone.goHome();
}
