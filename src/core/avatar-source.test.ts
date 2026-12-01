import { expect, it } from "vitest";
import { isImageAvatar } from "./avatar-source";

it("图片头像支持网络与本地栅格数据，不把其他协议当图片", () => {
  for (const source of ["https://example.com/a.png", "data:image/png;base64,AA=="]) expect(isImageAvatar(source)).toBe(true);
  for (const source of ["svg:bunny", "🙂", "javascript:alert(1)", "data:text/html,hello", undefined]) expect(isImageAvatar(source)).toBe(false);
});
