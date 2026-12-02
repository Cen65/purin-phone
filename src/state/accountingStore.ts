import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
import type { WalletEntry } from "./walletStore";
export interface BookEntry { id: string; date: string; cents: number; category: string; note: string; linked?: boolean }
interface State { manual: BookEntry[]; overrides: Record<string, { category?: string; note?: string; hidden?: boolean }>; save: (entry: Omit<BookEntry, "id">, id?: string) => void; remove: (id: string) => void; annotate: (id: string, category: string, note: string) => void }
export const useAccountingStore = create<State>()(persist(set => ({
  manual: [], overrides: {},
  save: (entry, id) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || !Number.isFinite(Date.parse(entry.date)) || new Date(entry.date).toISOString().slice(0, 10) !== entry.date || !Number.isSafeInteger(entry.cents) || !entry.cents || Math.abs(entry.cents) > 9999999999 || !entry.category.trim() || entry.category.length > 30 || !entry.note.trim() || entry.note.length > 200) throw new Error("请填写有效日期、金额、分类和备注"); set(state => ({ manual: id ? state.manual.map(item => item.id === id ? { ...entry, id } : item) : [...state.manual, { ...entry, id: uid() }] })); },
  remove: id => set(state => ({ manual: state.manual.filter(entry => entry.id !== id), overrides: { ...state.overrides, [id]: { ...state.overrides[id], hidden: true } } })),
  annotate: (id, category, note) => { if (!category.trim() || category.length > 30 || !note.trim() || note.length > 200) throw new Error("请填写分类和备注"); set(state => ({ overrides: { ...state.overrides, [id]: { ...state.overrides[id], category: category.trim(), note: note.trim() } } })); },
}), { name: "purin.accounting", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
export function bookEntries(ledger: WalletEntry[], manual: BookEntry[], overrides: State["overrides"]): BookEntry[] {
  const dateOf = (at: number) => { const date = new Date(at); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; };
  return [...manual, ...ledger.map(entry => ({ id: entry.id, date: dateOf(entry.at), cents: entry.cents, category: entry.reverses ? "撤销/退款" : "钱包交易", note: entry.note, linked: true }))].filter(entry => !overrides[entry.id]?.hidden).map(entry => ({ ...entry, ...overrides[entry.id] }));
}
