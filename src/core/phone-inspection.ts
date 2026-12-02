import { useWorldEventsStore,type WorldScope } from "../state/worldEventsStore";
import { useDiaryStore } from "../state/diaryStore";
export type InspectionKind="sms"|"social"|"orders"|"diary";
export function inspectionRows(scope:WorldScope,characterId:string,kind:InspectionKind,through=Date.now()) {
  if(kind==="diary")return useDiaryStore.getState().entries.filter(entry=>entry.worldId===scope.worldId&&entry.branchId===scope.branchId&&entry.authorId===characterId&&Date.parse(entry.date+"T00:00:00")<=through).map(entry=>({id:entry.id,text:entry.text,at:Date.parse(entry.date+"T00:00:00")}));
  return useWorldEventsStore.getState().read(scope,through).filter(event=>kind==="sms"?event.type==="sms.message"&&event.participantIds?.includes(characterId):kind==="social"?event.type==="social.post"&&event.actorId===characterId:event.type==="purchase.order"&&event.actorId===characterId).map(event=>({id:event.id,text:event.text,at:event.occurredAt}));
}
