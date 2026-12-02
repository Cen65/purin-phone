import { WorldModeSelector, StoryChannel } from "../../phone/StoryChannel";
import { useStoryStore } from "../../state/storyStore";
import { useRef, useState } from "react";
import type { AppProps } from "../types";
import {
  useCharactersStore,
  type CharacterDraft,
  toCard,
  parseCard,
  parseCharacterText,
} from "../../state/charactersStore";
import { useChatStore } from "../../state/chatStore";
import { useCallStore } from "../../state/callStore";
import { usePhoneStore } from "../../state/phoneStore";
import { useSettingsStore, isApiReady } from "../../state/settingsStore";
import { forgeCharacter } from "../../ai/characterForge";
import { affectionStage } from "../../ai/affection";
import { downloadTextFile } from "../../core/download";
import { saveImage } from "../../core/imageStore";
import { Icon } from "../../core/icons";
import { AvatarView } from "../../core/avatars";
import { bus } from "../../core/events";
import { AsyncImage, EmptyHint } from "../ui";
import "../../styles/contacts.css";
import { matchesContact } from "../../core/contact-search";

/**
 * 联系人 App：角色（Character）的增删改查 + 角色卡导入导出 + AI 捏人 + 拨打电话。
 * 点名字进聊天；📞 发起模拟来电（CallHost 接管界面）。
 */
function DailyContactsApp(_props: AppProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [forging, setForging] = useState(false);
  const [selected, select] = useState<string>();
  const character = useCharactersStore(state => state.characters.find(item => item.id === selected));

  if (forging) {
    return (
      <ForgeWizard
        onDone={() => setForging(false)}
        onManual={() => {
          setForging(false);
          setCreating(true);
        }}
      />
    );
  }
  if (creating || editingId) {
    return (
      <CharacterEditor
        characterId={editingId}
        onDone={() => {
          setCreating(false);
          setEditingId(null);
        }}
      />
    );
  }
  if (character) return <div className="contact-card-page"><nav className="contact-nav"><button onClick={() => select(undefined)}><Icon name="back" size={19}/>联系人</button><span/><button onClick={() => setEditingId(character.id)} aria-label={`编辑 ${character.name}`}>编辑</button></nav><div className="contact-card-content"><div className="contact-hero"><AvatarView avatar={character.avatar} size={88}/><h1>{character.name}</h1><p>{character.tagline || "你的联系人"}</p></div><div className="contact-shortcuts"><button onClick={() => usePhoneStore.getState().openApp("chat",{characterId:character.id})}><Icon name="chat" size={23}/>信息</button><button onClick={() => {useCallStore.getState().startIncoming(character.id);bus.emit("call:incoming",{characterId:character.id});}}><Icon name="phone" size={23}/>通话</button><button onClick={() => downloadTextFile(`${character.name}.角色卡.json`,JSON.stringify(toCard(character),null,2),"application/json;charset=utf-8")}><Icon name="download" size={23}/>分享角色卡</button></div><section className="contact-card-group"><small>关于</small><p>{character.systemPrompt || "还没有填写角色设定，点击编辑补充。"}</p></section><section className="contact-card-group"><small>共同记忆</small><p>{character.memory || "你们的故事，正要开始。"}</p></section><section className="contact-card-group"><small>关系</small><p>好感度 {character.affection ?? 50} · {affectionStage(character.affection ?? 50)}</p></section></div></div>;
  return (
    <ContactList
      onSelect={select}
      onCreate={() => setCreating(true)}
      onForge={() => setForging(true)}
    />
  );
}

function ContactList({
  onSelect,
  onCreate,
  onForge,
}: {
  onSelect: (id: string) => void;
  onCreate: () => void;
  onForge: () => void;
}) {
  const characters = useCharactersStore((s) => s.characters);
  const addCharacter = useCharactersStore((s) => s.addCharacter);
  const [more, showMore] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const visible = characters.filter(character => matchesContact(character, query)).sort((a,b) => a.name.localeCompare(b.name,"zh-CN"));

  async function importCard(file: File) {
    try {
      const text = await file.text();
      const draft = file.name.endsWith(".json") ? parseCard(text) : parseCharacterText(text);
      const character = addCharacter(draft);
      bus.emit("notify", { appId: "contacts", title: "导入成功", body: `已添加角色「${character.name}」` });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      bus.emit("notify", { kind: "error", title: "导入失败", body: message.slice(0, 80) });
    }
  }

  return (
    <div className="contacts">
      <nav className="contact-nav"><button onClick={() => usePhoneStore.getState().goHome()}><Icon name="back" size={19}/>桌面</button><span/><button aria-label="联系人更多操作" aria-expanded={more} onClick={() => showMore(!more)}>•••</button><button aria-label="新建角色" onClick={onCreate}><Icon name="plus" size={25}/></button></nav><h1 className="contacts-heading">联系人</h1>
      <div className="contacts-actions" hidden={!more}>
        <button type="button" className="primary" onClick={onCreate}>
          <Icon name="plus" size={14} /> 新建角色
        </button>
        <button type="button" className="secondary" onClick={onForge}>
          <Icon name="sparkle" size={14} /> AI 捏角色
        </button>
        <button type="button" className="secondary" onClick={() => fileRef.current?.click()}>
          <Icon name="download" size={14} /> 导入角色卡
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,.txt,.md,application/json,text/plain,text/markdown"
          className="hidden-file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importCard(file);
            e.target.value = "";
          }}
        />
      </div>
      {characters.length === 0 && <EmptyHint>暂无联系人，点上方按钮创建第一个角色吧</EmptyHint>}
      <label className="message-search">
        <Icon name="search" size={17}/>
        <input type="search" placeholder="搜索名字或简介" value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      {characters.length > 0 && visible.length === 0 && <EmptyHint>没有找到匹配的联系人</EmptyHint>}
      <ul className="contact-list">
        {visible.map((character) => (
          <li key={character.id} className="contact-row">
            <button
              type="button"
              className="contact-main"
              onClick={() => onSelect(character.id)}
            >
              <AvatarView avatar={character.avatar} className="avatar" />
              <span className="contact-info">
                <span className="contact-name">{character.name}</span>
                <span className="contact-tagline">{character.tagline || "（无简介）"}</span>
              </span>
            </button>

          </li>
        ))}
      </ul><p className="contact-count">{visible.length} 位联系人</p>
    </div>
  );
}

function CharacterEditor({ characterId, onDone }: { characterId: string | null; onDone: () => void }) {
  const character = useCharactersStore((s) => s.characters.find((c) => c.id === characterId));
  const { addCharacter, updateCharacter, removeCharacter } = useCharactersStore.getState();
  const clearConversation = useChatStore((s) => s.clearConversation);
  const [draft, setDraft] = useState<CharacterDraft>({
    name: character?.name ?? "",
    avatar: character?.avatar ?? "🙂",
    tagline: character?.tagline ?? "",
    systemPrompt: character?.systemPrompt ?? "",
    memory: character?.memory ?? "",
    firstMessage: character?.firstMessage ?? "",
    exampleDialogue: character?.exampleDialogue ?? "",
    styleLength: character?.styleLength ?? "short",
    styleEmoticon: character?.styleEmoticon ?? false,
    styleAction: character?.styleAction ?? false,
    proactiveEnabled: character?.proactiveEnabled !== false,
    sleepFrom: character?.sleepFrom ?? "",
    sleepTo: character?.sleepTo ?? "",
    affection: character?.affection ?? 50,
    referenceImageIds: character?.referenceImageIds ?? [],
  });
  const refFileRef = useRef<HTMLInputElement | null>(null);

  const addReferenceImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result ?? "");
      if (!dataUrl) return;
      const imageId = await saveImage(dataUrl);
      if (!imageId) return;
      setDraft((prev) => ({
        ...prev,
        referenceImageIds: [...(prev.referenceImageIds ?? []), imageId].slice(0, 3),
      }));
    };
    reader.readAsDataURL(file);
  };

  const save = () => {
    if (!draft.name.trim()) return;
    const cleaned: CharacterDraft = {
      ...draft,
      memoryFactId: draft.memory !== character?.memory ? undefined : character?.memoryFactId,
      memory: draft.memory?.trim() || undefined,
      firstMessage: draft.firstMessage?.trim() || undefined,
      exampleDialogue: draft.exampleDialogue?.trim() || undefined,
      sleepFrom: draft.sleepFrom?.trim() || undefined,
      sleepTo: draft.sleepTo?.trim() || undefined,
      referenceImageIds: draft.referenceImageIds?.length ? draft.referenceImageIds : undefined,
    };
    if (character) {
      updateCharacter(character.id, cleaned);
    } else {
      addCharacter(cleaned);
    }
    onDone();
  };

  return (
    <div className="editor contact-editor">
      <nav className="contact-nav"><button onClick={onDone}>取消</button><strong>{character ? "编辑联系人" : "新建联系人"}</strong><button onClick={save} disabled={!draft.name.trim()}>完成</button></nav>
      <div className="editor-row">
        <label className="field avatar-field">
          <span className="field-label">头像（emoji 或图片网址）</span>
          <input
            value={draft.avatar}
            maxLength={2048}
            aria-label="头像"
            onChange={(event) => setDraft({ ...draft, avatar: event.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">名字</span>
          <input
            value={draft.name}
            placeholder="角色名字"
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          />
        </label>
      </div>
      <label className="field">
        <span className="field-label">一句话简介</span>
        <input
          value={draft.tagline}
          placeholder="例如：高冷的猫咖店主"
          onChange={(event) => setDraft({ ...draft, tagline: event.target.value })}
        />
      </label>
      <label className="field">
        <span className="field-label">角色设定（会作为系统提示词）</span>
        <textarea
          rows={8}
          value={draft.systemPrompt}
          placeholder={"性格、说话风格、背景故事、与用户的关系……\n例如：表面高冷实则关心人，喜欢用反问句，养了一只叫「布丁」的猫。"}
          onChange={(event) => setDraft({ ...draft, systemPrompt: event.target.value })}
        />
      </label>
      <label className="field">
        <span className="field-label">长期记忆（会和设定一起注入提示词，可在聊天页顶部点「总结记忆」自动总结）</span>
        <textarea
          rows={4}
          value={draft.memory ?? ""}
          placeholder={"你们之间发生过的事……\n例如：用户喜欢在深夜找我聊天；上个月一起养了猫。"}
          onChange={(event) => setDraft({ ...draft, memory: event.target.value })}
        />
      </label>
      <label className="field">
        <span className="field-label">开场白（打开会话时自动说的第一句话）</span>
        <input
          value={draft.firstMessage ?? ""}
          placeholder="例如：你来啦？我刚好泡好茶。"
          onChange={(event) => setDraft({ ...draft, firstMessage: event.target.value })}
        />
      </label>
      <label className="field">
        <span className="field-label">对话示例（示范语气和口癖，不照抄内容）</span>
        <textarea
          rows={4}
          value={draft.exampleDialogue ?? ""}
          placeholder={"用户：在忙吗？\n角色：在等你消息呢，说吧。"}
          onChange={(event) => setDraft({ ...draft, exampleDialogue: event.target.value })}
        />
      </label>
      <label className="field">
        <span className="field-label">说话风格（让 TA 更像真人，少些 AI 味）</span>
        <div className="inline-row">
          <select
            value={draft.styleLength ?? "short"}
            onChange={(event) =>
              setDraft({ ...draft, styleLength: event.target.value as CharacterDraft["styleLength"] })
            }
          >
            <option value="short">话少（一两句，像随手回微信）</option>
            <option value="medium">适中（两三句）</option>
            <option value="long">话多（四五句）</option>
          </select>
          <button
            type="button"
            className="secondary"
            onClick={() => setDraft({ ...draft, styleEmoticon: !draft.styleEmoticon })}
          >
            {draft.styleEmoticon ? "表情 😊 开" : "表情 😊 关"}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => setDraft({ ...draft, styleAction: !draft.styleAction })}
          >
            {draft.styleAction ? "（小动作）开" : "（小动作）关"}
          </button>
        </div>
        <span className="field-hint">禁 markdown、禁说教、不承认自己是 AI——这些纪律默认已开启。</span>
      </label>
      <label className="field">
        <span className="field-label">主动消息（角色会自己找话题给你发消息）</span>
        <div className="inline-row">
          <button
            type="button"
            className="secondary"
            onClick={() => setDraft({ ...draft, proactiveEnabled: !draft.proactiveEnabled })}
          >
            {draft.proactiveEnabled === false ? "已关闭（点击开启）" : "已开启（点击关闭）"}
          </button>
        </div>
      </label>
      <label className="field">
        <span className="field-label">
          好感度：{draft.affection ?? 50} / 100（{affectionStage(draft.affection ?? 50)}）
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={draft.affection ?? 50}
          onChange={(event) => setDraft({ ...draft, affection: Number(event.target.value) })}
        />
        <span className="field-hint">影响 TA 的语气和热情程度；聊天时会随你的话自动涨落，心情由最近的话题决定。</span>
      </label>
      <div className="field">
        <span className="field-label">参考图（锁脸生图，最多 3 张）</span>
        <div className="composer-photo-row">
          {(draft.referenceImageIds ?? []).map((imageId) => (
            <div key={imageId} className="composer-photo">
              <AsyncImage imageId={imageId} className="composer-photo-img" alt="参考图" />
              <button
                type="button"
                className="composer-photo-remove"
                onClick={() =>
                  setDraft({
                    ...draft,
                    referenceImageIds: (draft.referenceImageIds ?? []).filter((id) => id !== imageId),
                  })
                }
              >
                ✕
              </button>
            </div>
          ))}
          {(draft.referenceImageIds?.length ?? 0) < 3 && (
            <button type="button" className="secondary" onClick={() => refFileRef.current?.click()}>
              <Icon name="image" size={14} /> 加参考图
            </button>
          )}
          <input
            ref={refFileRef}
            type="file"
            accept="image/*"
            className="hidden-file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) addReferenceImage(file);
              event.target.value = "";
            }}
          />
        </div>
        <span className="field-hint">
          给 TA 的 /画 和朋友圈配图会带上参考图保持外貌一致（需服务商支持图生图，不支持时自动普通生图）。
        </span>
      </div>
      <div className="editor-row">
        <label className="field">
          <span className="field-label">作息·入睡（可选）</span>
          <input
            type="time"
            value={draft.sleepFrom ?? ""}
            onChange={(event) => setDraft({ ...draft, sleepFrom: event.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">作息·起床（可选）</span>
          <input
            type="time"
            value={draft.sleepTo ?? ""}
            onChange={(event) => setDraft({ ...draft, sleepTo: event.target.value })}
          />
        </label>
      </div>
      <p className="field-hint">作息时间内角色不会主动发消息（例：23:00 – 07:00 表示晚睡早起型）；留空 = 全天可发。</p>
      <div className="editor-actions">
        <button type="button" className="primary" onClick={save} disabled={!draft.name.trim()}>
          保存
        </button>
        <button type="button" className="secondary" onClick={onDone}>
          取消
        </button>
        {character && (
          <button
            type="button"
            className="secondary"
            onClick={() =>
              downloadTextFile(
                `${character.name}.角色卡.json`,
                JSON.stringify(toCard(character), null, 2),
                "application/json;charset=utf-8",
              )
            }
          >
            <Icon name="download" size={14} /> 导出角色卡
          </button>
        )}
        {character && (
          <button
            type="button"
            className="danger"
            onClick={() => {
              if (!window.confirm(`删除「${character.name}」及其全部聊天记录？`)) return;
              removeCharacter(character.id);
              clearConversation(character.id);
              onDone();
            }}
          >
            删除
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * AI 捏人向导：填几个关键词，让 AI 生成一份角色设定，预览可改，满意再保存。
 */
function ForgeWizard({ onDone, onManual }: { onDone: () => void; onManual: () => void }) {
  const api = useSettingsStore((s) => s.api);
  const addCharacter = useCharactersStore((s) => s.addCharacter);
  const [form, setForm] = useState({
    gender: "",
    age: "",
    personality: "",
    speakingStyle: "",
    relationship: "",
    notes: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CharacterDraft | null>(null);

  const ready = isApiReady(api);

  const generate = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const forged = await forgeCharacter({
        gender: form.gender.trim() || undefined,
        age: form.age.trim() || undefined,
        personality: form.personality.trim() || undefined,
        speakingStyle: form.speakingStyle.trim() || undefined,
        relationship: form.relationship.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });
      setResult({
        name: forged.name,
        avatar: forged.avatar,
        tagline: forged.tagline,
        systemPrompt: forged.systemPrompt,
        memory: forged.memory,
        firstMessage: forged.firstMessage,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!result?.name.trim()) return;
    const character = addCharacter({
      ...result,
      memory: result.memory?.trim() || undefined,
      firstMessage: result.firstMessage?.trim() || undefined,
    });
    bus.emit("notify", { appId: "contacts", title: "角色已创建", body: `「${character.name}」加入联系人` });
    onDone();
  };

  if (!ready) {
    return (
      <div className="editor">
        <EmptyHint>AI 捏人需要先配置 AI 服务（API 地址 / Key / 模型）。</EmptyHint>
        <div className="editor-actions">
          <button type="button" className="primary" onClick={onManual}>
            手动创建
          </button>
          <button type="button" className="secondary" onClick={onDone}>
            返回
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="editor">
        <h3 className="forge-title">
          <Icon name="sparkle" size={18} /> 预览 · 满意就保存
        </h3>
        <div className="editor-row">
          <label className="field avatar-field">
            <span className="field-label">头像</span>
            <input
              value={result.avatar}
              maxLength={4}
              onChange={(e) => setResult({ ...result, avatar: e.target.value })}
            />
          </label>
          <label className="field">
            <span className="field-label">名字</span>
            <input value={result.name} onChange={(e) => setResult({ ...result, name: e.target.value })} />
          </label>
        </div>
        <label className="field">
          <span className="field-label">一句话简介</span>
          <input value={result.tagline} onChange={(e) => setResult({ ...result, tagline: e.target.value })} />
        </label>
        <label className="field">
          <span className="field-label">角色设定</span>
          <textarea
            rows={6}
            value={result.systemPrompt}
            onChange={(e) => setResult({ ...result, systemPrompt: e.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">开场白</span>
          <input
            value={result.firstMessage ?? ""}
            onChange={(e) => setResult({ ...result, firstMessage: e.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">初始记忆</span>
          <textarea
            rows={2}
            value={result.memory ?? ""}
            onChange={(e) => setResult({ ...result, memory: e.target.value })}
          />
        </label>
        <div className="editor-actions">
          <button type="button" className="primary" onClick={save} disabled={!result.name.trim()}>
            保存角色
          </button>
          <button type="button" className="secondary" onClick={() => setResult(null)} disabled={busy}>
            重新生成
          </button>
          <button type="button" className="secondary" onClick={onDone}>
            取消
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="editor">
      <h3 className="forge-title">
        <Icon name="sparkle" size={18} /> AI 捏角色
      </h3>
      <p className="forge-hint">填几个关键词（都可留空），AI 会生成名字、设定、开场白。</p>
      <div className="editor-row">
        <label className="field">
          <span className="field-label">性别</span>
          <input
            value={form.gender}
            placeholder="女 / 男 / 不限"
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">年龄段</span>
          <input
            value={form.age}
            placeholder="二十多岁 / 少年"
            onChange={(e) => setForm({ ...form, age: e.target.value })}
          />
        </label>
      </div>
      <label className="field">
        <span className="field-label">性格</span>
        <input
          value={form.personality}
          placeholder="例如：温柔、话痨、傲娇、社恐"
          onChange={(e) => setForm({ ...form, personality: e.target.value })}
        />
      </label>
      <label className="field">
        <span className="field-label">说话风格</span>
        <input
          value={form.speakingStyle}
          placeholder="例如：短句、爱用颜文字、毒舌但心软"
          onChange={(e) => setForm({ ...form, speakingStyle: e.target.value })}
        />
      </label>
      <label className="field">
        <span className="field-label">和我的关系</span>
        <input
          value={form.relationship}
          placeholder="例如：青梅竹马、网友、同事"
          onChange={(e) => setForm({ ...form, relationship: e.target.value })}
        />
      </label>
      <label className="field">
        <span className="field-label">补充设定</span>
        <textarea
          rows={3}
          value={form.notes}
          placeholder="背景故事、职业、爱好……"
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </label>
      {error && <p className="forge-error">{error}</p>}
      <div className="editor-actions">
        <button type="button" className="primary" onClick={() => void generate()} disabled={busy}>
          {busy ? "生成中…" : "开始捏人"}
        </button>
        <button type="button" className="secondary" onClick={onManual}>
          手动创建
        </button>
        <button type="button" className="secondary" onClick={onDone} disabled={busy}>
          取消
        </button>
      </div>
    </div>
  );
}

export default function ContactsApp(props: AppProps) {
  const active=useStoryStore(state=>state.activeRunId);
  const [settings, showSettings]=useState(false);
  return <div className="contacts-app">{active ? <><nav className="contact-nav"><button onClick={()=>usePhoneStore.getState().goHome()}><Icon name="back" size={19}/>桌面</button><strong>剧情联系人</strong><button onClick={()=>showSettings(!settings)}>世界</button></nav><StoryChannel kind="status"/></> : <DailyContactsApp {...props}/>}<button className="contact-world-link" onClick={()=>showSettings(!settings)}>世界与剧情设置</button>{settings && <WorldModeSelector/>}</div>;
}
