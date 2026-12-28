import { describe, expect, it } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { setLanguage } from "@/test/setup";
import {
  changeLocalBookmark,
  forgetAccount,
  storedAccountBookmarks,
  storedAuthToken,
  storedBookmarks,
  storedLastSynced,
  storedPopupWarningHidden,
  storedRecentTools,
  storedSurface,
} from "./storage";

const { local } = fakeBrowser.storage;

/** A bookmark as 2.0 to 2.0.8 stored it */
const QR = {
  alias: "qr-code-generator",
  name: "QR code generator",
  description: "Makes QR codes",
  url: "https://rapidtoolset.com/en/tool/qr-code-generator",
};

describe("what earlier versions stored", () => {
  it("reads everything 2.0.8 stored", async () => {
    await local.set({
      tool_hub_bookmarks: [QR],
      tool_hub_auth_token: "token",
      tool_hub_last_synced: 1_700_000_000_000,
      tool_hub_popup_warning_hidden: true,
      tool_hub_tab: "bookmarks",
      tool_hub_query: "json",
      tool_hub_open_tool: QR,
      tool_hub_open_tools_in: "popup",
      tool_hub_sidebar_tab: "sync",
      tool_hub_sidebar_query: "pdf",
      tool_hub_sidebar_open_tool: QR,
      tool_hub_sidebar_open_tools_in: "tab",
    });
    expect(await storedBookmarks.get()).toEqual([QR]);
    expect(await storedAuthToken.get()).toBe("token");
    expect(await storedLastSynced.get()).toBe(1_700_000_000_000);
    expect(await storedPopupWarningHidden.get()).toBe(true);
    expect(await storedSurface.popup.tab.get()).toBe("bookmarks");
    expect(await storedSurface.popup.query.get()).toBe("json");
    expect(await storedSurface.popup.openTool.get()).toEqual(QR);
    expect(await storedSurface.popup.openToolsIn.get()).toBe("popup");
    expect(await storedSurface.sidebar.tab.get()).toBe("sync");
    expect(await storedSurface.sidebar.query.get()).toBe("pdf");
    expect(await storedSurface.sidebar.openTool.get()).toEqual(QR);
    expect(await storedSurface.sidebar.openToolsIn.get()).toBe("tab");
    // New since
    expect(await storedAccountBookmarks.get()).toBeNull();
    expect(await storedRecentTools.get()).toEqual([]);
  });

  it("reads bookmarks from before 2.0, which have no alias", async () => {
    const { alias: _, ...withoutAlias } = QR;
    await local.set({ tool_hub_bookmarks: [withoutAlias] });
    expect(await storedBookmarks.get()).toEqual([QR]);
  });

  it("shows a tool bookmarked in two languages once, opening it in the browser's", async () => {
    setLanguage("de-DE");
    const german = {
      ...QR,
      name: "QR-Code-Generator",
      url: QR.url.replace("/en/", "/de/"),
    };
    await local.set({ tool_hub_bookmarks: [QR, german] });
    expect(await storedBookmarks.get()).toEqual([{ ...QR, url: german.url }]);
  });

  it("reads only as many recently used tools as it shows", async () => {
    const recent = ["a", "b", "c", "d"].map((alias) => ({
      ...QR,
      alias,
      url: `https://rapidtoolset.com/en/tool/${alias}`,
    }));
    await local.set({ tool_hub_recent_tools: recent });
    expect(await storedRecentTools.get()).toEqual(recent.slice(0, 3));
  });

  it("does without values it can't read", async () => {
    await local.set({
      tool_hub_bookmarks: [null, "x", {}, { url: "not a URL" }, QR],
      tool_hub_auth_token: 5,
      tool_hub_last_synced: "yesterday",
      tool_hub_tab: "gone",
      tool_hub_open_tool: { name: "No alias" },
      tool_hub_open_tools_in: "window",
      tool_hub_recent_tools: "x",
    });
    expect(await storedBookmarks.get()).toEqual([QR]);
    expect(await storedAuthToken.get()).toBeNull();
    expect(await storedLastSynced.get()).toBeNull();
    expect(await storedSurface.popup.tab.get()).toBe("online");
    expect(await storedSurface.popup.openTool.get()).toBeNull();
    expect(await storedSurface.popup.openToolsIn.get()).toBe("tab");
    expect(await storedRecentTools.get()).toEqual([]);
  });

  it("stores bookmarks as 2.0.8 reads them, for users going back", async () => {
    await changeLocalBookmark(QR, true);
    expect(await local.get()).toEqual({ tool_hub_bookmarks: [QR] });
  });
});

describe("changeLocalBookmark", () => {
  it("removes a tool bookmarked in another language", async () => {
    await local.set({ tool_hub_bookmarks: [QR] });
    setLanguage("fr");
    const french = { ...QR, url: QR.url.replace("/en/", "/fr/") };
    expect(await changeLocalBookmark(french, false)).toEqual([]);
  });
});

describe("forgetAccount", () => {
  it("leaves this device's bookmarks and settings", async () => {
    const kept = {
      tool_hub_bookmarks: [QR],
      tool_hub_recent_tools: [QR],
      tool_hub_open_tools_in: "popup",
    };
    await local.set({
      ...kept,
      tool_hub_auth_token: "token",
      tool_hub_account_bookmarks: [QR],
      tool_hub_last_synced: 1,
    });
    await forgetAccount();
    expect(await local.get()).toEqual(kept);
  });
});
