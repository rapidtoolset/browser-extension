import { describe, expect, it } from "vitest";
import { fileName } from "./page-image";

describe("fileName", () => {
  it.each([
    ["https://a.b/photo.jpg?w=600", "image/jpeg", "photo.jpg"],
    // The file's type, not the address's
    ["https://a.b/photo.jpg", "image/webp", "photo.webp"],
    ["https://a.b/logo.svg", "image/svg+xml", "logo.svg"],
    ["https://a.b/caf%C3%A9%2Fmenu.png", "image/png", "café-menu.png"],
    ["https://a.b/%E0%A4%A.png", "image/png", "image.png"],
    ["https://a.b/", "image/png", "image.png"],
    ["data:image/png;base64,AAAA", "image/png", "image.png"],
  ])("names %s (%s) %s", (src, type, name) => {
    expect(fileName(src, `data:${type};base64,AAAA`)).toBe(name);
  });
});
