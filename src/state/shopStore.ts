import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { safeLocalStorage } from "../core/storage";
import { uid } from "../core/id";
import { usePaymentStore } from "./paymentStore";
import { useWorldEventsStore, DAILY_SCOPE } from "./worldEventsStore";
export const PRODUCTS = [{ id: "cup", name: "白瓷马克杯", cents: 2900, description: "日常热饮用杯，虚拟商品" }, { id: "book", name: "空白手帐", cents: 1800, description: "记录生活的小本子，虚拟商品" }, { id: "flowers", name: "一束白色鲜花", cents: 5900, description: "送给角色的日常礼物，虚拟商品" }];
export interface ShopOrder { id: string; items: { name: string; qty: number; cents: number }[]; total: number; paymentId: string; stage: "pending" | "paid" | "shipped" | "received" | "refunded" | "cancelled"; at: number }
interface State { cart: Record<string, number>; orders: ShopOrder[]; quantity: (id: string, quantity: number) => void; checkout: () => ShopOrder; pay: (id: string) => void; advance: (id: string) => void; cancel: (id: string) => void; refund: (id: string) => void }
export const useShopStore = create<State>()(persist((set, get) => ({
  cart: {}, orders: [],
  quantity: (id, quantity) => { if (!PRODUCTS.some(item => item.id === id) || !Number.isInteger(quantity) || quantity < 0 || quantity > 99) throw new Error("商品或数量无效"); set(state => ({ cart: { ...state.cart, [id]: quantity } })); },
  checkout: () => {
    const items = PRODUCTS.filter(item => get().cart[item.id] > 0).map(item => ({ name: item.name, cents: item.cents, qty: get().cart[item.id] })); if (!items.length) throw new Error("购物车为空");
    const total = items.reduce((sum, item) => sum + item.cents * item.qty, 0); const id = uid(); const payment = usePaymentStore.getState().create(`order:${id}`, "Purin 虚拟商店", total, "send"); const order: ShopOrder = { id, items, total, paymentId: payment.id, stage: "pending", at: Date.now() }; set(state => ({ cart: {}, orders: [...state.orders, order] })); return order;
  },
  pay: id => { const order = get().orders.find(item => item.id === id); if (!order || !["pending", "paid"].includes(order.stage)) throw new Error("订单不能支付"); usePaymentStore.getState().settle(order.paymentId); set(state => ({ orders: state.orders.map(item => item.id === id ? { ...item, stage: "paid" } : item) })); },
  advance: id => { const order = get().orders.find(item => item.id === id); const payment = usePaymentStore.getState().payments.find(item => item.id === order?.paymentId); if (!order || payment?.status !== "paid" || !["paid", "shipped"].includes(order.stage)) throw new Error("请先完成支付，订单只能按配送顺序推进"); const stage = order.stage === "paid" ? "shipped" : "received"; if (stage === "received") useWorldEventsStore.getState().record({ ...DAILY_SCOPE, type: "purchase.order", sourceId: id, actorId: "me", text: `已收到虚拟订单：${order.items.map(item => `${item.name} ×${item.qty}`).join("、")}`, occurredAt: Date.now() }); set(state => ({ orders: state.orders.map(item => item.id === id ? { ...item, stage } : item) })); },
  cancel: id => { const order = get().orders.find(item => item.id === id); if (!order || order.stage !== "pending") throw new Error("只有未付款订单可以取消"); usePaymentStore.getState().cancel(order.paymentId); set(state => ({ orders: state.orders.map(item => item.id === id ? { ...item, stage: "cancelled" } : item) })); },
  refund: id => { const order = get().orders.find(item => item.id === id); if (!order) throw new Error("订单不存在"); usePaymentStore.getState().refund(order.paymentId); },
}), { name: "purin.shop", version: 1, storage: createJSONStorage(() => safeLocalStorage) }));
usePaymentStore.subscribe(state => {
  const changed = useShopStore.getState().orders.filter(order => state.payments.some(payment => payment.id === order.paymentId && ["refunded", "cancelled"].includes(payment.status) && payment.status !== order.stage));
  if (!changed.length) return;
  for (const order of changed) useWorldEventsStore.getState().withdraw(DAILY_SCOPE, "purchase.order", order.id);
  useShopStore.setState(current => ({ orders: current.orders.map(order => { const payment = state.payments.find(item => item.id === order.paymentId); return payment?.status === "refunded" || payment?.status === "cancelled" ? { ...order, stage: payment.status } : order; }) }));
});
