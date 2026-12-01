export const isBackupKey = (key: string) => /^(purin|my-phone)\./.test(key);
export const isPortableKey = (key: string) => isBackupKey(key) && !/^(purin|my-phone)\.(license|device)$/.test(key);

export function portableValue(key: string, value: string): string {
  if (!/^(purin|my-phone)\.settings$/.test(key)) return value;
  const data = JSON.parse(value);
  if (data && typeof data === "object") {
    const settings = data.state ?? data;
    if (settings.api && typeof settings.api === "object") settings.api.apiKey = "";
  }
  return JSON.stringify(data);
}
