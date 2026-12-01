import { afterEach, expect, it, vi } from "vitest";
import { parseFullBackup, replaceBackupData, restoreFullBackup } from "./full-backup";
import * as imageStore from "./imageStore";
import { portableValue } from "./backup-data";
import { beginMaintenance, trackOperation } from "./operations";
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const pack = (data: Record<string, string>, version = 2) => JSON.stringify({ type: "purin.backup", version, data, images: [] });
it("迁移旧键且以新键为准，排除 API 密钥与设备凭据", () => {
  const settings = JSON.stringify({ version: 2, state: { api: { provider: "p", baseUrl: "https://example.com", model: "m", apiKey: "private-test-key" } } });
  const parsed = parseFullBackup(pack({ "my-phone.seed.v2": "1", "purin.seed.v2": "2", "purin.settings": settings, "purin.license": "secret", "other.key": "no" }, 1));
  expect(parsed.version).toBe(2);expect(parsed.data["purin.seed.v2"]).toBe("2");
  expect(parsed.data["purin.settings"]).not.toContain("private-test-key");expect(parsed.data["purin.license"]).toBeUndefined();expect(parsed.data["other.key"]).toBeUndefined();
  expect(portableValue("purin.settings", settings)).not.toContain("private-test-key");
});
it("拒绝坏 JSON、未来版本、损坏列表与重复图片", () => {
  expect(() => parseFullBackup("bad")).toThrow();expect(() => parseFullBackup(pack({}, 99))).toThrow();
  expect(() => parseFullBackup(pack({ "purin.characters": '{"version":1,"state":{"characters":{}}}' }))).toThrow();
  expect(() => parseFullBackup(pack({ "purin.chat": '{"version":99,"state":{"messages":{}}}' }))).toThrow();
  expect(() => parseFullBackup(JSON.stringify({ type: "purin.backup", version: 2, data: {}, images: [{ id: "x", dataUrl: "data:image/png;base64,AA==", createdAt: 1 }, { id: "x", dataUrl: "data:image/png;base64,AA==", createdAt: 1 }] }))).toThrow();
});
it("配额写入失败回滚原数据，同时保留非应用键和设备绑定", () => {
  const values: Record<string, string> = { "purin.seed.v2": "1", "purin.license": "device-bound", "other.key": "untouched" };let fail = true;
  const storage = { get length() { return Object.keys(values).length; }, key: (i: number) => Object.keys(values)[i] ?? null, getItem: (key: string) => values[key] ?? null,
    removeItem: (key: string) => { delete values[key]; }, setItem: (key: string, value: string) => { if (key === "purin.new" && fail) { fail = false; throw new Error("quota"); } values[key] = value; } } as Storage;
  expect(() => replaceBackupData(storage, { "purin.seed.v2": "2", "purin.new": "3" })).toThrow("quota");
  expect(values).toEqual({ "purin.seed.v2": "1", "purin.license": "device-bound", "other.key": "untouched" });
  replaceBackupData(storage, { "purin.new": "3" });expect(values["purin.seed.v2"]).toBeUndefined();expect(values["purin.license"]).toBe("device-bound");
});
it("生成期间不允许恢复，恢复期间不启动新网络调用", async () => {
  let release!: () => void;const pending = trackOperation(() => new Promise<void>(resolve => { release = resolve; }));
  expect(() => beginMaintenance()).toThrow();release();await pending;
  const finish = beginMaintenance();try { await expect(trackOperation(async () => 1)).rejects.toThrow("恢复中"); } finally { finish(); }
});

it("文本恢复失败后恢复原图片集合", async () => {
  const old = { id: "old", dataUrl: "data:image/png;base64,AA==", createdAt: 1 };
  vi.spyOn(imageStore, "listStoredImages").mockResolvedValue([old]);
  const replace = vi.spyOn(imageStore, "replaceStoredImages").mockResolvedValue();
  let fail = true;const values: Record<string, string> = { "purin.seed.v2": "1" };
  vi.stubGlobal("window", { localStorage: { get length() { return Object.keys(values).length; }, key: (i: number) => Object.keys(values)[i], getItem: (key: string) => values[key] ?? null, removeItem: (key: string) => { delete values[key]; }, setItem: (key: string, value: string) => { if (fail) { fail = false; throw new Error("quota"); } values[key] = value; } } });
  await expect(restoreFullBackup(pack({ "purin.seed.v2": "2" }))).rejects.toThrow("quota");
  expect(replace.mock.calls).toEqual([[[]], [[old]]]);expect(values["purin.seed.v2"]).toBe("1");
});
