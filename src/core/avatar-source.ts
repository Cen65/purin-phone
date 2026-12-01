export function isImageAvatar(value: string | undefined): boolean {
  return !!value && /^(https?:\/\/|data:image\/(png|jpeg|gif|webp);base64,)/i.test(value);
}
