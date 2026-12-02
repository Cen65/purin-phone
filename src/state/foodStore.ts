import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
import { usePaymentStore } from "./paymentStore";
import { useWorldEventsStore, DAILY_SCOPE } from "./worldEventsStore";
export const MEALS = [{ id: "cup", name: "番茄牛肉饭", cents: 2900, description: "暖食小馆 · 虚拟餐品" }, { id: "book", name: "蔬菜沙拉", cents: 1800, description: "轻食厨房 · 虚拟餐品" }, { id: "flowers", name: "双人套餐", cents: 5900, description: "暖食小馆 · 虚拟餐品" }];
export interface FoodOrder { id: string; items: { name: string; qty: number; cents: number }[]; total: number; paymentId: string; stage: "pending" | "paid" | "shipped" | "received" | "refunded" | "cancelled"; at: number }
interface State { cart: Record<string, number>; orders: FoodOrder[]; quantity: (id: string, quantity: number) => void; checkout: () => FoodOrder; pay: (id: string) => void; advance: (id: string) => void; cancel: (id: string) => void; refund: (id: string) => void }
export const useFoodStore = create<State>()(persist((set, get) => ({
  cart: {}, orders: [],
  quantity: (id, quantity) => { if (!MEALS.some(item => item.id === id) || !Number.isInteger(quantity) || quantity < 0 || quantity > 99) throw new Error("商品或数量无效"); set(state => ({ cart: { ...state.cart, [id]: quantity } })); },
  checkout: () => {
    const items = MEALS.filter(item => get().cart[item.id] > 0).map(item => ({ name: item.name, cents: item.cents, qty: get().cart[item.id] })); if (!items.length) throw new Error("购物车为空");
    const total = items.reduce((sum, item) => sum + item.cents * item.qty, 0); const id = uid(); const payment = usePaymentStore.getState().create(`food:${id}`, "Purin 虚拟外卖", total, "send"); const order: FoodOrder = { id, items, total, paymentId: payment.id, stage: "pending", at: Date.now() }; set(state => ({ cart: {}, orders: [...state.orders, order] })); return order;
  },
  pay: id => { const order = get().orders.find(item => item.id === id); if (!order || !["pending", "paid"].includes(order.stage)) throw new Error("订单不能支付"); usePaymentStore.getState().settle(order.paymentId); set(state => ({ orders: state.orders.map(item => item.id === id ? { ...item, stage: "paid" } : item) })); },
  advance: id => { const order = get().orders.find(item => item.id === id); const payment = usePaymentStore.getState().payments.find(item => item.id === order?.paymentId); if (!order || payment?.status !== "paid" || !["paid", "shipped"].includes(order.stage)) throw new Error("请先完成支付，订单只能按配送顺序推进"); const stage = order.stage === "paid" ? "shipped" : "received"; if (stage === "received") useWorldEventsStore.getState().record({ ...DAILY_SCOPE, type: "purchase.order", sourceId: id, actorId: "me", text: `已收到虚拟外卖：${order.items.map(item => `${item.name} ×${item.qty}`).join("、")}`, occurredAt: Date.now() }); set(state => ({ orders: state.orders.map(item => item.id === id ? { ...item, stage } : item) })); },
  cancel: id => { const order = get().orders.find(item => item.id === id); if (!order || order.stage !== "pending") throw new Error("只有未付款订单可以取消"); usePaymentStore.getState().cancel(order.paymentId); set(state => ({ orders: state.orders.map(item => item.id === id ? { ...item, stage: "cancelled" } : item) })); },
  refund: id => { const order = get().orders.find(item => item.id === id); if (!order) throw new Error("订单不存在"); usePaymentStore.getState().refund(order.paymentId); },
}), { name: "purin.food", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
usePaymentStore.subscribe(state => {
  const changed = useFoodStore.getState().orders.filter(order => state.payments.some(payment => payment.id === order.paymentId && ["refunded", "cancelled"].includes(payment.status) && payment.status !== order.stage));
  if (!changed.length) return;
  for (const order of changed) useWorldEventsStore.getState().withdraw(DAILY_SCOPE, "purchase.order", order.id);
  useFoodStore.setState(current => ({ orders: current.orders.map(order => { const payment = state.payments.find(item => item.id === order.paymentId); return payment?.status === "refunded" || payment?.status === "cancelled" ? { ...order, stage: payment.status } : order; }) }));
});
