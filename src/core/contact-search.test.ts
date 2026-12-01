import { describe, expect, it } from "vitest";
import { matchesContact } from "./contact-search";

describe("联系人查找", () => {
  const contact = { name: "Alice 阿茶", tagline: "猫咖店主" };
  it("支持名字、简介、大小写与首尾空格", () => {
    expect(matchesContact(contact, " ALICE ")).toBe(true);
    expect(matchesContact(contact, "店主")).toBe(true);
    expect(matchesContact(contact, "不存在")).toBe(false);
  });
  it("空搜索恢复全部联系人，同名可按简介区分", () => {
    expect(matchesContact(contact, " ")).toBe(true);
    expect(matchesContact({ name: contact.name, tagline: "学校老师" }, "店主")).toBe(false);
  });
});
