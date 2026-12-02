import type { StoryRun } from "../state/storyStore";
export function storyProjection(run: StoryRun) {
  return run.log.map(step => ({ step, node: run.story.nodes.find(node => node.id === step.nodeId) })).filter(item => item.node?.characterId).map(({step,node})=>({id:step.id,characterId:node!.characterId!,sms:node!.sms,post:node!.post,status:node!.status,at:step.clock}));
}
