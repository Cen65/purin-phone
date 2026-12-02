import { useWorldEventsStore,type WorldScope } from "../state/worldEventsStore";
import { useDiaryStore } from "../state/diaryStore";
import type { ShareKind } from "../state/reverseStore";
export function reverseRows(scope:WorldScope,characterId:string,kinds:ShareKind[],through=Date.now()) {
  const rows=useWorldEventsStore.getState().read(scope,through).filter(event=>event.actorId==="me"&&(kinds.includes("chat")&&event.type==="chat.message"&&event.participantIds?.includes(characterId)||kinds.includes("social")&&event.type==="social.post"||kinds.includes("orders")&&event.type==="purchase.order")).map(event=>({id:event.id,text:event.text}));
  if(kinds.includes("diary"))for(const entry of useDiaryStore.getState().entries.filter(entry=>entry.authorId==="me"&&entry.worldId===scope.worldId&&entry.branchId===scope.branchId&&Date.parse(entry.date+"T00:00:00")<=through))rows.push({id:entry.id,text:entry.text});return rows.slice(-20);
}
