import { afterEach, expect, it, vi } from "vitest";
afterEach(() => vi.unstubAllGlobals());
it("配额失败保留最新会话值、导出兜底值并提示，删除失败不读回旧值", async () => {
  vi.resetModules();let failing = true;const values: Record<string, string> = { "purin.quota-test": '"old"' };
  const storage = { get length() { return Object.keys(values).length; }, key: (i: number) => Object.keys(values)[i], getItem: (key: string) => values[key] ?? null,
    setItem: (key: string, value: string) => { if (failing) throw new Error("quota"); values[key] = value; },
    removeItem: (key: string) => { if (failing) throw new Error("quota"); delete values[key]; } };
  vi.stubGlobal("localStorage", storage);vi.stubGlobal("window", { localStorage: storage });
  const { safeLocalStorage } = await import("./storage");const { bus } = await import("./events");const notice = vi.fn();const off = bus.on("notify", notice);
  try {
    safeLocalStorage.setItem("purin.quota-test", '"new"');expect(safeLocalStorage.getItem("purin.quota-test")).toBe('"new"');
    const { createBackup } = await import("./backup");expect(createBackup().data["purin.quota-test"]).toBe('"new"');expect(notice).toHaveBeenCalledOnce();
    safeLocalStorage.removeItem("purin.quota-test");expect(safeLocalStorage.getItem("purin.quota-test")).toBeNull();
    failing = false;safeLocalStorage.setItem("purin.quota-test", '"saved"');expect(values["purin.quota-test"]).toBe('"saved"');
  } finally { off(); }
});
