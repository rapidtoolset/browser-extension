import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { setUpContextMenu } from "./context-menu";

type Click = Browser.contextMenus.OnClickData;
type Tab = Browser.tabs.Tab;

const PAGE = { id: 7, windowId: 1, index: 2 } as Tab;
const OPENED = 8;

let items: Browser.contextMenus.CreateProperties[];
let click: (info: Partial<Click>, tab?: Tab) => void;
let openedUrl: string | undefined;
/** What the opened tab got, by window property */
let handedOver: Record<string, unknown>;
/** What the script reading the right-clicked page finds: its selection, or the image */
let found: unknown;

beforeEach(async () => {
  items = [];
  openedUrl = undefined;
  handedOver = {};
  found = undefined;
  // The in-memory browser has no context menus and scripts
  Object.assign(fakeBrowser, {
    contextMenus: {
      onClicked: {
        addListener: (listener: typeof click) => (click = listener),
      },
      removeAll: async () => {},
      create: (item: (typeof items)[number]) => items.push(item),
    },
    scripting: {
      executeScript: async ({
        target,
        args,
      }: {
        target: { tabId: number };
        args: [string, string, string, unknown];
      }) => {
        if (target.tabId === PAGE.id) return [{ result: found }];
        const [url, property, , value] = args;
        expect(url).toBe(openedUrl);
        handedOver[property] = value;
        return [{ result: true }];
      },
    },
  });
  vi.spyOn(fakeBrowser.tabs, "create").mockImplementation((async ({
    url,
  }: {
    url: string;
  }) => {
    openedUrl = url;
    return { id: OPENED };
  }) as unknown as typeof fakeBrowser.tabs.create);
  Object.assign(fakeBrowser.tabs, {
    captureVisibleTab: async () => "data:image/png;base64,AAAA",
  });
  setUpContextMenu();
  await vi.waitFor(() => expect(items.length).toBeGreaterThan(1));
});

describe("the menu", () => {
  it("has each item once, after the submenu it's in", () => {
    const ids = items.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [index, { parentId }] of items.entries()) {
      if (index === 0) continue;
      expect(ids.slice(0, index)).toContain(parentId);
    }
  });

  it("offers these tools on an image, none in a submenu", () => {
    const onImages = items.filter(({ contexts }) =>
      (contexts as string[]).includes("image"),
    );
    const [menu, ...tools] = onImages;
    expect(new Set(tools.map(({ parentId }) => parentId))).toEqual(
      new Set([menu!.id]),
    );
    expect(tools.map(({ id }) => id)).toEqual([
      "read-qr",
      "extract-text",
      "extract-colors",
      "image-compressor",
      "image-cropper",
      "image-resizer",
      "image-rotator",
      "image-censor",
      "image-converter",
    ]);
  });
});

describe("a click", () => {
  it("hands over the selection, which isn't in the address", async () => {
    found = "my secret\ntext";
    click(
      { menuItemId: "case-upperCase", selectionText: "my secret text" },
      PAGE,
    );
    await vi.waitFor(() =>
      expect(handedOver).toEqual({
        __extensionText: {
          input: "my secret\ntext",
          options: { to: "upperCase" },
        },
      }),
    );
    expect(openedUrl).toBe("https://rapidtoolset.com/en/tool/case-converter");
  });

  it("hands over an image's file", async () => {
    found = { dataUrl: "data:image/jpeg;base64,AAAA", lang: "de" };
    click(
      { menuItemId: "image-cropper", srcUrl: "https://a.b/photo.jpg" },
      PAGE,
    );
    await vi.waitFor(() =>
      expect(handedOver).toEqual({
        __extensionFile: {
          dataUrl: "data:image/jpeg;base64,AAAA",
          name: "photo.jpg",
          screenshot: false,
          options: { lang: "de" },
        },
      }),
    );
    expect(openedUrl).toBe("https://rapidtoolset.com/en/tool/image-cropper");
  });

  it("opens an image tool empty where the image can't be read", async () => {
    click({ menuItemId: "read-qr", srcUrl: "https://a.b/photo.jpg" }, PAGE);
    await vi.waitFor(() =>
      expect(openedUrl).toBe("https://rapidtoolset.com/en/tool/qr-code-reader"),
    );
    expect(handedOver).toEqual({});
  });
});
