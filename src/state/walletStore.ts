import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
export function moneyCents(input: string): number {
  if (!/^(0|[1-9]\d{0,7})(\.\d{1,2})?$/.test(input.trim())) throw new Error("请输入正数金额，最多两位小数");
  const [whole, fraction = ""] = input.trim().split("."); const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (cents <= 0 || !Number.isSafeInteger(cents)) throw new Error("金额必须大于零"); return cents;
}
export interface WalletEntry { id: string; key: string; cents: number; note: string; at: number; reverses?: string }
interface State { entries: WalletEntry[]; balance: () => number; post: (key: string, cents: number, note: string) => WalletEntry; reverse: (id: string) => WalletEntry }
export const useWalletStore = create<State>()(persist((set, get) => ({
  entries: [], balance: () => get().entries.reduce((sum, entry) => sum + entry.cents, 0),
  post: (key, cents, note) => {
    if (!key.trim() || !Number.isSafeInteger(cents) || !cents || Math.abs(cents) > 9999999999 || !note.trim() || note.length > 200) throw new Error("流水金额或备注无效");
    const existing = get().entries.find(entry => entry.key === key); if (existing) { if (existing.cents !== cents || existing.note !== note.trim()) throw new Error("重复操作参数不一致"); return existing; }
    if (get().balance() + cents < 0) throw new Error("虚拟余额不足");
    const entry: WalletEntry = { id: uid(), key, cents, note: note.trim(), at: Date.now() }; set(state => ({ entries: [...state.entries, entry] })); return entry;
  },
  reverse: id => {
    const entry = get().entries.find(item => item.id === id); if (!entry || entry.reverses) throw new Error("该流水不能撤销");
    const previous = get().entries.find(item => item.reverses === id); if (previous) return previous;
    if (get().balance() - entry.cents < 0) throw new Error("余额不足以撤销该笔收入");
    const reversal: WalletEntry = { id: uid(), key: `reversal:${id}`, cents: -entry.cents, note: `撤销：${entry.note}`, at: Date.now(), reverses: id }; set(state => ({ entries: [...state.entries, reversal] })); return reversal;
  },
}), { name: "purin.wallet", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
