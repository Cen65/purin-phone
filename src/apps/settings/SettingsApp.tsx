import { Icon } from "../../core/icons";
import { usePhoneStore } from "../../state/phoneStore";
import "../../styles/settings.css";
import { AssistantSettings } from "../../phone/DesktopAssistant";
import { LockSettings } from "./LockSettings";
import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../types";
import { useSettingsStore } from "../../state/settingsStore";
import { listProviders, getProvider } from "../../ai/providers";
import { PROVIDER_PRESETS } from "../../ai/presets";
import { getThemes, getTheme, registerTheme, exportTheme, parseThemePack } from "../../theme/themes";
import { ENTITLEMENT_STATUS_LABELS, getEntitlementProvider } from "../../core/entitlement";
import { downloadTextFile } from "../../core/download";
import { downloadFullBackup, restoreFullBackup } from "../../core/full-backup";
import { speak, ttsSupported } from "../../core/tts";
import { useProactiveStore } from "../../state/proactiveStore";
import { Section, Field } from "../ui";
import { WorldJournal } from "./WorldJournal";
import { MemoryPanel } from "./MemoryPanel";
import { BeautyManager } from "./BeautyManager";

/**
 * 设置 App：AI 服务（含服务商预设）、聊天、外观、用户画像。
 * 新注册的 Provider / 主题会自动出现在下拉框里——注册表模式的直接收益。
 */
const SETTINGS_PAGES = [
  ["persona","个人资料","contacts","昵称与个人信息"],
  ["ai","AI 服务","sparkle","模型服务与连接"],
  ["chat","聊天","chat","主动消息、语音与上下文"],
  ["appearance","外观","image","主题、字体与显示"],
  ["beauty","美化包","edit","图标、壁纸与自定义布局"],
  ["memory","共同记忆","worldbook","角色记忆与来源"],
  ["journal","共同经历","notes","日常世界里的记录"],
  ["assistant","桌面小助手","contacts","陪伴角色与快捷入口"],
  ["lock","锁屏","lock","虚拟口令与锁屏"],
  ["backup","备份与恢复","download","导出、恢复本机数据"],
  ["about","关于","info","版本与授权状态"],
] as const;

export default function SettingsApp(_props: AppProps) {
  const requested = usePhoneStore(state=>state.params.settings) as {section?:string}|undefined;
  const [page,setPage] = useState(SETTINGS_PAGES.some(item=>item[0]===requested?.section)?requested!.section!:"home");
  const [query,setQuery] = useState("");
  const settingsBody = useRef<HTMLElement>(null);
  useEffect(()=>{settingsBody.current?.scrollTo(0,0);},[page]);
  useEffect(()=>{setPage(SETTINGS_PAGES.some(item=>item[0]===requested?.section)?requested!.section!:"home");},[requested?.section]);
  const api = useSettingsStore((s) => s.api);
  const persona = useSettingsStore((s) => s.persona);
  const themeId = useSettingsStore((s) => s.themeId);
  const windowSize = useSettingsStore((s) => s.windowSize);
  const imageModel = useSettingsStore((s) => s.imageModel);
  const voiceAutoSpeak = useSettingsStore((s) => s.voiceAutoSpeak);
  const memoryAuto = useSettingsStore((s) => s.memoryAuto);
  const impressionAuto = useSettingsStore((s) => s.impressionAuto);
  const affectionLlm = useSettingsStore((s) => s.affectionLlm);
  const momentImageOn = useSettingsStore((s) => s.momentImageOn);
  const engineOn = useProactiveStore((s) => s.engineOn);
  const gapMinutes = useProactiveStore((s) => s.gapMinutes);
  const momentsOn = useProactiveStore((s) => s.momentsOn);
  const momentGapMinutes = useProactiveStore((s) => s.momentGapMinutes);
  const setEngineOn = useProactiveStore((s) => s.setEngineOn);
  const setGapMinutes = useProactiveStore((s) => s.setGapMinutes);
  const setMomentsOn = useProactiveStore((s) => s.setMomentsOn);
  const setMomentGapMinutes = useProactiveStore((s) => s.setMomentGapMinutes);
  const setApi = useSettingsStore((s) => s.setApi);
  const setPersona = useSettingsStore((s) => s.setPersona);
  const setThemeId = useSettingsStore((s) => s.setThemeId);
  const setWindowSize = useSettingsStore((s) => s.setWindowSize);
  const setImageModel = useSettingsStore((s) => s.setImageModel);
  const setVoiceAutoSpeak = useSettingsStore((s) => s.setVoiceAutoSpeak);
  const setMemoryAuto = useSettingsStore((s) => s.setMemoryAuto);
  const setImpressionAuto = useSettingsStore((s) => s.setImpressionAuto);
  const setAffectionLlm = useSettingsStore((s) => s.setAffectionLlm);
  const setMomentImageOn = useSettingsStore((s) => s.setMomentImageOn);

  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [models, setModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [unbinding, setUnbinding] = useState(false);
  const [unbindMessage, setUnbindMessage] = useState<string | null>(null);
  const [themeImport, setThemeImport] = useState("");
  const [themeMessage, setThemeMessage] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const backupFileRef = useRef<HTMLInputElement>(null);

  const applyImportedTheme = async () => {
    try {
      const pack = parseThemePack(themeImport);
      registerTheme(pack);
      setThemeId(pack.id);
      setThemeMessage(`已应用主题「${pack.label}」（本次会话）`);
    } catch (error) {
      setThemeMessage(error instanceof Error ? error.message : String(error));
    }
  };

  const providers = listProviders();
  const themes = getThemes();

  const entitlement = getEntitlementProvider();
  const entitlementState = entitlement.describe();
  const entitlementText = [
    `${ENTITLEMENT_STATUS_LABELS[entitlementState.status]}（${entitlement.label}）`,
    entitlementState.plan ? `套餐：${entitlementState.plan}` : null,
    entitlementState.expiresAt
      ? `有效期至：${new Date(entitlementState.expiresAt).toLocaleDateString()}`
      : null,
    entitlementState.message ?? null,
  ]
    .filter(Boolean)
    .join(" · ");

  const runTest = async () => {
    const provider = getProvider(api.provider) ?? getProvider("openai-compatible");
    if (!provider?.testConnection) {
      setTestResult("该 Provider 未实现连接测试");
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const result = await provider.testConnection({ ...api });
      setTestResult(result.message);
    } finally {
      setTesting(false);
    }
  };

  const runUnbind = async () => {
    if (!entitlement.deactivate || unbinding) return;
    if (!window.confirm("确定解绑本设备？解绑后可在新设备上用同一激活码重新激活（有效期不变）。")) return;
    setUnbinding(true);
    setUnbindMessage(null);
    try {
      const outcome = await entitlement.deactivate();
      setUnbindMessage(outcome.message ?? (outcome.status === "unactivated" ? "已解绑" : "解绑失败"));
    } finally {
      setUnbinding(false);
    }
  };

  const loadModels = async () => {
    const provider = getProvider(api.provider) ?? getProvider("openai-compatible");
    if (!provider?.listModels) {
      setModels([]);
      return;
    }
    setLoadingModels(true);
    try {
      setModels(await provider.listModels({ ...api }));
    } catch (error) {
      setModels([]);
      setTestResult(`拉取模型失败：${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setLoadingModels(false);
    }
  };

  return (
    <div className="settings-native" data-settings-page={page}>
      <header className="settings-navigation"><button aria-label={page==="home"?"返回桌面":"返回设置"} onClick={()=>page==="home"?usePhoneStore.getState().goHome():setPage("home")}><Icon name="back" size={22}/>{page==="home"?"桌面":"设置"}</button>{page!=="home"&&<h1>{SETTINGS_PAGES.find(item=>item[0]===page)?.[1]??"设置"}</h1>}<span/></header>
      <main className="settings-body" ref={settingsBody}>
      {page==="home"&&<><h1 className="settings-heading">设置</h1><label className="settings-search"><Icon name="search" size={17}/><input aria-label="搜索设置" placeholder="搜索" value={query} onChange={e=>setQuery(e.target.value)}/></label><button className="settings-persona" onClick={()=>setPage("persona")}><span>{(persona.nickname||"我").slice(0,1)}</span><div><strong>{persona.nickname||"我的小手机"}</strong><small>个人资料与昵称</small></div><Icon name="back" size={15}/></button><section className="settings-directory">{SETTINGS_PAGES.filter(item=>item[0]!=="persona"&&(item[1]+item[3]).includes(query)).map(([id,title,icon,description])=><button key={id} aria-label={title} onClick={()=>setPage(id)}><span className="settings-item-icon"><Icon name={icon} size={21}/></span><span><b>{title}</b><small>{description}</small></span><Icon name="back" size={14}/></button>)}</section>{query&&!SETTINGS_PAGES.some(item=>(item[1]+item[3]).includes(query))&&<p className="settings-empty">没有找到设置</p>}<p className="settings-local">Purin · 属于你的小手机</p></>}
      {backupBusy && <div className="modal-mask" style={{ position: "fixed", inset: 0, zIndex: 9999 }} role="status" aria-live="polite"><div className="modal">正在处理备份，请稍候…</div></div>}
      {page==="ai" && <Section title="AI 服务">
        <Field label="常用服务商" hint="点一下自动填 Base URL 和推荐模型，Key 还是要自己填">
          <div className="preset-row">
            {PROVIDER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`chip ${api.baseUrl === preset.baseUrl ? "chip-on" : ""}`}
                onClick={() => setApi({ baseUrl: preset.baseUrl, model: preset.models[0] ?? api.model })}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="接口类型" hint="OpenAI 兼容接口适用于 OpenAI / DeepSeek / 通义 / 各类中转站">
          <select value={api.provider} onChange={(event) => setApi({ provider: event.target.value })}>
            {providers.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Base URL" hint="一般以 /v1 结尾，例如 https://api.deepseek.com/v1">
          <input
            value={api.baseUrl}
            placeholder="https://example.com/v1"
            onChange={(event) => setApi({ baseUrl: event.target.value.trim() })}
          />
        </Field>
        <Field label="API Key" hint="保存在本机，发起请求时用于向你配置的模型服务认证">
          <div className="inline-row">
            <input
              type={showKey ? "text" : "password"}
              value={api.apiKey}
              placeholder="sk-…"
              onChange={(event) => setApi({ apiKey: event.target.value.trim() })}
            />
            <button type="button" className="secondary" onClick={() => setShowKey((v) => !v)}>
              {showKey ? "隐藏" : "显示"}
            </button>
          </div>
        </Field>
        <Field label="模型" hint="可手动填写，或点击「拉取模型」从服务端获取">
          <div className="inline-row">
            {models.length > 0 ? (
              <select value={api.model} onChange={(event) => setApi({ model: event.target.value })}>
                {!models.includes(api.model) && <option value={api.model}>{api.model || "（选择模型）"}</option>}
                {models.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={api.model}
                placeholder="例如 deepseek-chat"
                onChange={(event) => setApi({ model: event.target.value.trim() })}
              />
            )}
            <button type="button" className="secondary" onClick={() => void loadModels()} disabled={loadingModels}>
              {loadingModels ? "拉取中…" : "拉取模型"}
            </button>
          </div>
        </Field>
        <Field
          label="生图模型（可选）"
          hint="填了才能在聊天里用「/画 xxx」生图，例如 Kwai-Kolors、dall-e-3；留空 = 不启用"
        >
          <input
            value={imageModel}
            placeholder="例如 Kwai-Kolors / dall-e-3"
            onChange={(event) => setImageModel(event.target.value.trim())}
          />
        </Field>
        <div className="inline-row">
          <button type="button" className="primary" onClick={() => void runTest()} disabled={testing}>
            {testing ? "测试中…" : "测试连接"}
          </button>
          {testResult && <span className="test-result">{testResult}</span>}
        </div>
      </Section>}

      {page==="persona" && <Section title="我">
        <Field label="昵称" hint="AI 会这样称呼你">
          <input
            value={persona.nickname}
            placeholder="你的昵称"
            onChange={(event) => setPersona({ nickname: event.target.value })}
          />
        </Field>
      </Section>}

      {page==="chat" && <Section title="聊天">
        <Field label="主动消息" hint="角色会自己找话题给你发消息（应用打开期间）；每个角色的开关在联系人编辑页">
          <div className="inline-row">
            <button type="button" className="secondary" onClick={() => setEngineOn(!engineOn)}>
              {engineOn ? "已开启（点击关闭）" : "已关闭（点击开启）"}
            </button>
            <select value={gapMinutes} onChange={(event) => setGapMinutes(Number(event.target.value))}>
              {[60, 120, 240, 480].map((minutes) => (
                <option key={minutes} value={minutes}>
                  间隔约 {minutes < 60 ? `${minutes} 分钟` : minutes < 1440 ? `${minutes / 60} 小时` : "1 天"}
                </option>
              ))}
            </select>
          </div>
        </Field>
        <Field label="记忆自动巩固" hint="聊过约 12 条后，自动把新对话要点并进角色的长期记忆（也可在聊天页顶部手动总结）">
          <div className="inline-row">
            <button type="button" className="secondary" onClick={() => setMemoryAuto(!memoryAuto)}>
              {memoryAuto ? "已开启（点击关闭）" : "已关闭（点击开启）"}
            </button>
          </div>
        </Field>
        <Field label="印象自动巩固" hint="攒够约 24 条新对话后，自动刷新「TA 眼中的你」并注入提示词（也可在聊天页顶部手动刷新）">
          <div className="inline-row">
            <button type="button" className="secondary" onClick={() => setImpressionAuto(!impressionAuto)}>
              {impressionAuto ? "已开启（点击关闭）" : "已关闭（点击开启）"}
            </button>
          </div>
        </Field>
        <Field label="好感度 LLM 打分" hint="让模型理解讽刺和反话，好感度变化更自然；开启后每轮回复多一次小请求。关闭 = 关键词法（零成本）">
          <div className="inline-row">
            <button type="button" className="secondary" onClick={() => setAffectionLlm(!affectionLlm)}>
              {affectionLlm ? "已开启（点击关闭）" : "已关闭（点击开启）"}
            </button>
          </div>
        </Field>
        <Field label="朋友圈自动发帖" hint="角色们隔一阵子自己发朋友圈（应用打开期间）；睡眠作息内的角色不发">
          <div className="inline-row">
            <button type="button" className="secondary" onClick={() => setMomentsOn(!momentsOn)}>
              {momentsOn ? "已开启（点击关闭）" : "已关闭（点击开启）"}
            </button>
            <select
              value={momentGapMinutes}
              onChange={(event) => setMomentGapMinutes(Number(event.target.value))}
            >
              {[120, 240, 480, 720].map((minutes) => (
                <option key={minutes} value={minutes}>
                  间隔约 {minutes / 60} 小时
                </option>
              ))}
            </select>
          </div>
        </Field>
        <Field label="朋友圈配图" hint="角色发圈时顺手生成一张配图（需在 AI 服务里配置生图模型；生成失败则发纯文字）">
          <div className="inline-row">
            <button type="button" className="secondary" onClick={() => setMomentImageOn(!momentImageOn)}>
              {momentImageOn ? "已开启（点击关闭）" : "已关闭（点击开启）"}
            </button>
          </div>
        </Field>
        <Field label="上下文条数" hint="每次请求带给 AI 的最近消息条数；更省额度调小，更记得住前文调大">
          <select value={windowSize} onChange={(event) => setWindowSize(Number(event.target.value))}>
            {[10, 20, 40, 80].map((size) => (
              <option key={size} value={size}>
                最近 {size} 条
              </option>
            ))}
          </select>
        </Field>
        <Field label="自动朗读回复" hint={ttsSupported() ? "用浏览器内置语音朗读 AI 回复，也可在聊天页顶部开关" : "当前浏览器不支持语音合成"}>
          <div className="inline-row">
            <button type="button" className="secondary" onClick={() => setVoiceAutoSpeak(!voiceAutoSpeak)}>
              {voiceAutoSpeak ? "已开启（点击关闭）" : "已关闭（点击开启）"}
            </button>
            {ttsSupported() && (
              <button type="button" className="secondary" onClick={() => speak("你好，我是你的小手机，很高兴认识你。")}>
                试听语音
              </button>
            )}
          </div>
        </Field>
      </Section>}

      {page==="appearance" && <Section title="外观">
        <Field label="主题">
          <select value={themeId} onChange={(event) => setThemeId(event.target.value)}>
            {themes.map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="导出当前主题" hint="导出为 JSON 主题包，可分享给别人导入">
          <button
            type="button"
            className="secondary"
            onClick={() => {
              const theme = getTheme(themeId);
              if (!theme) return;
              downloadTextFile(
                `${theme.id}.purin-theme.json`,
                exportTheme(theme),
                "application/json;charset=utf-8",
              );
            }}
          >
            导出主题包
          </button>
        </Field>
        <Field label="导入主题包" hint="粘贴 purin-theme JSON，应用后立即生效（本次会话）">
          <textarea
            rows={3}
            placeholder='{"type":"purin.theme","id":"my-theme",...}'
            value={themeImport}
            onChange={(event) => setThemeImport(event.target.value)}
          />
          <div className="editor-actions">
            <button type="button" className="secondary" disabled={!themeImport.trim()} onClick={() => void applyImportedTheme()}>
              应用主题
            </button>
          </div>
          {themeMessage ? <p className="about-text">{themeMessage}</p> : null}
        </Field>
      </Section>}

      {page==="backup" && <Section title="备份与恢复">
        <Field label="全量备份" hint="包含角色、聊天、世界书、共同记忆和本地图片。API 密钥、激活凭据和设备绑定不导出，恢复后需重新配置模型密钥。">
          <button type="button" className="primary" aria-label="导出备份文件" disabled={backupBusy} onClick={() => {
            setBackupBusy(true); void downloadFullBackup().then(() => setBackupMessage("备份已导出（含图片，不含密钥）"))
              .catch(error => setBackupMessage(error instanceof Error ? error.message : String(error))).finally(() => setBackupBusy(false));
          }}>
            导出备份文件
          </button>
        </Field>
        <Field label="恢复备份" hint="导入会替换当前应用数据，请先导出备份。支持旧版备份；失败会尝试回滚，成功后刷新。">
          <button type="button" className="secondary" disabled={backupBusy} onClick={() => backupFileRef.current?.click()}>
            选择备份文件
          </button>
          <input
            ref={backupFileRef}
            aria-label="恢复备份文件"
            type="file"
            accept=".json,application/json"
            className="hidden-file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              if (file.size > 50 * 1024 * 1024) { setBackupMessage("备份超过 50MB，无法恢复"); return; }
              if (!window.confirm("恢复将替换当前应用数据。确认已导出当前数据备份并继续？")) return;
              setBackupBusy(true);
              void file
                .text()
                .then(async (json) => {
                  const restored = await restoreFullBackup(json);
                  setBackupMessage(`已恢复 ${restored} 项数据，即将刷新页面…`);
                  window.setTimeout(() => window.location.reload(), 800);
                })
                .catch((error: unknown) => {
                  setBackupMessage(error instanceof Error ? error.message : String(error));
                }).finally(() => setBackupBusy(false));
            }}
          />
          {backupMessage ? <p className="about-text">{backupMessage}</p> : null}
        </Field>
      </Section>}

      {page==="journal" && <WorldJournal />}
      {page==="memory" && <MemoryPanel />}
      {page==="beauty" && <BeautyManager />}
      {page==="assistant" && <AssistantSettings expanded/>}{page==="lock" && <LockSettings expanded/>}
      {page==="about" && <Section title="关于">
        <Field label="授权状态">
          <p className="about-text">{entitlementText}</p>
          {entitlement.id === "license-server" && entitlementState.status === "active" ? (
            <button
              type="button"
              className="secondary"
              disabled={unbinding}
              onClick={() => void runUnbind()}
            >
              {unbinding ? "解绑中…" : "解绑本设备（换设备用）"}
            </button>
          ) : null}
          {unbindMessage ? <p className="about-text">{unbindMessage}</p> : null}
        </Field>
        <p className="about-text">
          Purin v0.2.0 —— 一部跑在浏览器里的虚拟手机。
          数据保存在当前浏览器，可在备份中导出；扩展应用可在应用商店按需安装。
        </p>
      </Section>}
      </main>
    </div>
  );
}
