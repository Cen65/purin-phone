import { useStoryStore } from "../state/storyStore";
import { useCharactersStore } from "../state/charactersStore";
import { storyProjection } from "../core/story-projection";
export function WorldModeSelector() {
  const story = useStoryStore(); return <label className="field" style={{padding:12}}>世界模式<select aria-label="世界模式" value={story.activeRunId} onChange={event=>story.activate(event.target.value)}><option value="">日常陪伴</option>{story.runs.map(run=><option key={run.id} value={run.id}>{run.story.title} · {run.id.slice(0,6)}</option>)}</select></label>;
}
export function StoryChannel({kind}:{kind:"sms"|"post"|"status"}) {
  const run = useStoryStore(state=>state.runs.find(run=>run.id===state.activeRunId)); const characters=useCharactersStore(state=>state.characters);
  if(!run)return null; const projection=storyProjection(run); const visible=kind==="status" ? [...new Map(projection.filter(item=>item.status).map(item=>[item.characterId,item])).values()] : projection.filter(item=>item[kind]);
  return <section className="social-app" aria-label="剧情渠道"><h3>{run.story.title} · {kind==="sms"?"剧情短信":kind==="post"?"剧情推特":"角色剧情状态"}</h3><p className="field-hint">由已进入场景的剧本设定同步，随回档和分支切换更新。日常记录单独保存。</p>{visible.length?visible.map(item=><article className="social-post" key={item.id}><strong>{characters.find(character=>character.id===item.characterId)?.name??"已删除角色"}</strong><p>{item[kind]}</p><small>{new Date(item.at).toLocaleString()}</small></article>):<p>当前剧情阶段尚无内容。</p>}</section>;
}
