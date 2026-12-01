import { useState } from "react";
import { useCharactersStore } from "../../state/charactersStore";
import { useMemoryFactsStore } from "../../state/memoryFactsStore";
import { useWorldEventsStore, DAILY_SCOPE } from "../../state/worldEventsStore";
import { forgetCharacterMemory, memoryTextFor } from "../../core/character-memory";
import { Section } from "../ui";
import { useChatStore } from "../../state/chatStore";

function CharacterMemory({ characterId }: { characterId: string }) {
  const character = useCharactersStore(state => state.characters.find(item => item.id === characterId));
  const facts = useMemoryFactsStore(state => state.facts);
  const events = useWorldEventsStore(state => state.events);
  const fact = facts.find(item => item.characterId === characterId && item.worldId === DAILY_SCOPE.worldId && item.branchId === DAILY_SCOPE.branchId);
  const [text, setText] = useState(character ? memoryTextFor(character) : "");
  const [ids, setIds] = useState(fact?.sourceIds ?? []);
  const [notice, setNotice] = useState("");
  if (!character) return null;
  const sources = events.filter(event => event.worldId === DAILY_SCOPE.worldId && event.branchId === DAILY_SCOPE.branchId && event.occurredAt <= Date.now() &&
    (event.type === "social.post" || event.actorId === characterId || event.participantIds?.includes(characterId)));
  const available = new Set(sources.map(event => event.id));
  function save() {
    try {
      const saved = useMemoryFactsStore.getState().save(DAILY_SCOPE, characterId, text, ids.filter(id => available.has(id)));
      useCharactersStore.getState().updateCharacter(characterId, { memory: saved.text, memoryFactId: saved.id,
        memoryCursor: useChatStore.getState().messages[characterId]?.at(-1)?.id });
      setNotice("记忆已保存，下一次对话生效");
    } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
  }
  return <div>
    <label className="field"><span className="field-label">记忆内容</span><textarea aria-label="记忆内容" rows={5} maxLength={2000} value={text} onChange={event => setText(event.target.value)} /></label>
    <details><summary>查看和选择记忆来源（{ids.filter(id => available.has(id)).length}）</summary>
      {sources.length === 0 && <p className="field-hint">没有可选来源；可以保存手动记忆。</p>}
      {sources.map(event => <label key={event.id} className="field"><span><input type="checkbox" checked={ids.includes(event.id)} onChange={change => setIds(previous => change.target.checked ? [...new Set([...previous, event.id])] : previous.filter(id => id !== event.id))} />{event.text}</span></label>)}
    </details>
    <p className="field-hint">修正后以保存内容为准。删除记忆不会删除原始聊天；删除来源会停用引用该来源的记忆。</p>
    <div className="editor-actions"><button type="button" disabled={!text.trim()} onClick={save}>保存共同记忆</button>
      <button type="button" onClick={() => { if (!confirm("删除这份共同记忆？原始聊天保留。")) return; forgetCharacterMemory(characterId); setText(""); setIds([]); setNotice("记忆已删除"); }}>删除共同记忆</button></div>
    <p role="status">{notice}</p>
  </div>;
}

export function MemoryPanel() {
  const characters = useCharactersStore(state => state.characters);
  const [selectedId, setSelectedId] = useState("");
  const active = characters.some(character => character.id === selectedId) ? selectedId : characters[0]?.id;
  return <Section title="共同记忆"><label className="field"><span className="field-label">记忆所属角色</span>
    <select aria-label="记忆所属角色" value={active ?? ""} onChange={event => setSelectedId(event.target.value)}>{characters.map(character => <option key={character.id} value={character.id}>{character.name}</option>)}</select></label>
    {active ? <CharacterMemory key={active} characterId={active} /> : <p>先在联系人中创建角色。</p>}
  </Section>;
}
