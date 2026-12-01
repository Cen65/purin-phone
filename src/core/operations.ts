let pending = 0;
let maintenance = false;
export async function trackOperation<T>(work: () => Promise<T>): Promise<T> {
  if (maintenance) throw new Error("数据恢复中，请稍后再试");
  pending++;
  try { return await work(); } finally { pending--; }
}
export function beginMaintenance(): () => void {
  if (pending || maintenance) throw new Error("仍有生成或网络操作进行中，请结束后再恢复备份");
  maintenance = true;
  return () => { maintenance = false; };
}
