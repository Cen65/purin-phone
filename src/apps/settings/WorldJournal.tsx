import { useWorldEventsStore, DAILY_SCOPE } from "../../state/worldEventsStore";
import { useCharactersStore } from "../../state/charactersStore";
import { Section, EmptyHint } from "../ui";

export function WorldJournal() {
  const events = useWorldEventsStore(state => state.events);
  const characters = useCharactersStore(state => state.characters);
  const recent = events.filter(event => event.worldId === DAILY_SCOPE.worldId && event.branchId === DAILY_SCOPE.branchId && event.occurredAt <= Date.now()).slice(-20).reverse();
  return <Section title="共同经历">
    <p className="field-hint">记录本世界的聊天和动态。剧情分支不会混入这里。</p>
    {!recent.length && <EmptyHint>还没有新的共同经历</EmptyHint>}
    {recent.map(event => <article key={event.id} className="section" data-world-event={event.id}>
      <strong>{event.actorId === "me" ? "我" : characters.find(character => character.id === event.actorId)?.name ?? "角色"}</strong>
      <small> · {event.type === "chat.message" ? "聊天" : "动态"} · {new Date(event.occurredAt).toLocaleString("zh-CN")}</small>
      <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{event.text}</p>
    </article>)}
  </Section>;
}
