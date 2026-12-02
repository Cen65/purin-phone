import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { useWalletStore } from "./walletStore";
import { uid } from "../core/id";
export interface Payment { id: string; key: string; recipient: string; cents: number; kind: "send" | "receive"; status: "pending" | "paid" | "refunded" | "cancelled"; ledgerId?: string; at: number }
interface State { payments: Payment[]; create: (key: string, recipient: string, cents: number, kind: Payment["kind"]) => Payment; settle: (id: string) => void; refund: (id: string) => void; cancel: (id: string) => void }
export const usePaymentStore = create<State>()(persist((set, get) => ({
  payments: [],
  create: (key, recipient, cents, kind) => { if (!key || !recipient.trim() || recipient.length > 80 || !Number.isSafeInteger(cents) || cents <= 0 || cents > 9999999999) throw new Error("收件人或金额无效"); const existing = get().payments.find(item => item.key === key); if (existing) { if (existing.recipient !== recipient.trim() || existing.cents !== cents || existing.kind !== kind) throw new Error("支付请求重复但参数不一致"); return existing; } const payment: Payment = { id: uid(), key, recipient: recipient.trim(), cents, kind, status: "pending", at: Date.now() }; set(state => ({ payments: [...state.payments, payment] })); return payment; },
  settle: id => { const payment = get().payments.find(item => item.id === id); if (!payment || payment.status === "cancelled" || payment.status === "refunded") throw new Error("支付已关闭"); if (payment.status === "paid") return; const entry = useWalletStore.getState().post(`payment:${id}`, payment.cents * (payment.kind === "send" ? -1 : 1), `${payment.kind === "send" ? "转账给" : "收款自"}${payment.recipient}`); set(state => ({ payments: state.payments.map(item => item.id === id ? { ...item, status: "paid", ledgerId: entry.id } : item) })); },
  refund: id => { const payment = get().payments.find(item => item.id === id); if (payment?.status === "refunded") return; if (!payment || payment.status !== "paid" || !payment.ledgerId) throw new Error("只有已完成支付可以退款"); useWalletStore.getState().reverse(payment.ledgerId); set(state => ({ payments: state.payments.map(item => item.id === id ? { ...item, status: "refunded" } : item) })); },
  cancel: id => { const payment = get().payments.find(item => item.id === id); if (!payment || payment.status !== "pending") throw new Error("只有待确认支付可以取消"); set(state => ({ payments: state.payments.map(item => item.id === id ? { ...item, status: "cancelled" } : item) })); },
}), { name: "purin.payments", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
