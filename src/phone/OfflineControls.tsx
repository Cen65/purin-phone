import { useOfflineStore } from "../state/offlineStore";
export function OfflineControls({characterId,busy}:{characterId:string;busy:boolean}) {
  const store=useOfflineStore();const session=store.sessions[characterId];
  return <section style={{padding:"8px 12px",borderBottom:"1px solid var(--c-border)"}}><button aria-label={session?.active?"结束线下，返回聊天":"切换线下模式"} type="button" disabled={busy} aria-pressed={session?.active??false} onClick={()=>store.configure(characterId,!session?.active,session?.scene??"")}>{session?.active?"结束线下，返回聊天":"切换线下模式"}</button>{session?.active&&<label className="field">当前线下场景<input aria-label="线下场景" disabled={busy} maxLength={1000} placeholder="例如：周末一起在咖啡馆" value={session.scene} onChange={event=>store.configure(characterId,true,event.target.value)} /><small>行动与回复保存在同一会话；退出后共同记忆保留。</small></label>}</section>;
}
