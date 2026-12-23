import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import type { Tool } from "@/lib/types";
import { FakeWebsite } from "@/test/website";
import { useBookmarks } from "./useBookmarks";

const { local } = fakeBrowser.storage;

const tool = (alias: string): Tool => ({
  alias,
  name: `${alias} name`,
  description: `${alias} description`,
  url: `https://rapidtoolset.com/en/tool/${alias}`,
});

/** Opens a page of the extension, and closes it. */
async function open() {
  const page = renderHook(() => useBookmarks());
  await waitFor(() => expect(page.result.current.loading).toBe(false));
  return {
    get current() {
      return page.result.current;
    },
    aliases: () => page.result.current.bookmarks.map(({ alias }) => alias),
    synced: () =>
      waitFor(() => expect(page.result.current.syncing).toBe(false)),
    close: page.unmount,
  };
}

/** A promise to resolve from outside */
function gate() {
  let open = () => {};
  const promise = new Promise<void>((resolve) => (open = resolve));
  return { promise, open };
}

let website: FakeWebsite;
beforeEach(() => {
  website = new FakeWebsite();
  // Goes to the extension's other pages. The in-memory browser would send it back to this one too
  vi.spyOn(fakeBrowser.runtime, "sendMessage").mockResolvedValue(undefined);
});

describe("without an account", () => {
  it("keeps bookmarks on this device, without asking the website", async () => {
    const page = await open();
    await act(() => page.current.toggle(tool("a")));
    await act(() => page.current.toggle(tool("b")));
    await act(() => page.current.toggle(tool("a")));
    expect(page.aliases()).toEqual(["b"]);
    expect(await local.get()).toEqual({ tool_hub_bookmarks: [tool("b")] });
    expect(website.requests).toEqual([]);
  });
});

describe("with an account", () => {
  it("shows the account's bookmarks after updating from 2.0.8, which kept none", async () => {
    website.bookmarks = ["a", "b"];
    await local.set({ tool_hub_auth_token: "token", tool_hub_last_synced: 1 });
    const page = await open();
    await page.synced();
    expect(page.aliases()).toEqual(["a", "b"]);
    expect(page.current.user?.name).toBe("Name");
    expect(await local.get()).toMatchObject({
      tool_hub_auth_token: "token",
      tool_hub_account_bookmarks: [tool("a"), tool("b")],
    });
  });

  it("shows them right away the next time, and offline", async () => {
    website.unreachable.add("*");
    await local.set({
      tool_hub_auth_token: "token",
      tool_hub_account_bookmarks: [tool("a")],
    });
    const page = await open();
    expect(page.aliases()).toEqual(["a"]);
    await page.synced();
    expect(page.aliases()).toEqual(["a"]);
    expect(page.current.syncError).toBe("errorUnreachable");
    expect(page.current.connected).toBe(true);
  });

  it("moves more local bookmarks to it than the website takes at once", async () => {
    const local450 = Array.from({ length: 450 }, (_, i) => tool(`tool-${i}`));
    await local.set({
      tool_hub_auth_token: "token",
      tool_hub_bookmarks: local450,
    });
    const page = await open();
    await page.synced();
    expect(website.added.map(({ length }) => length)).toEqual([200, 200, 50]);
    expect(page.aliases()).toHaveLength(450);
    expect(await local.get("tool_hub_bookmarks")).toEqual({
      tool_hub_bookmarks: undefined,
    });
  });

  it("keeps and shows local bookmarks it couldn't move", async () => {
    website.bookmarks = ["a"];
    website.unreachable.add("POST bookmarks");
    await local.set({
      tool_hub_auth_token: "token",
      tool_hub_account_bookmarks: [tool("a")],
      tool_hub_bookmarks: [tool("b")],
    });
    const page = await open();
    await page.synced();
    expect(page.aliases()).toEqual(["a", "b"]);
    expect(await local.get("tool_hub_bookmarks")).toEqual({
      tool_hub_bookmarks: [tool("b")],
    });
  });

  it("keeps a change made while the bookmarks load", async () => {
    website.bookmarks = ["a", "b"];
    await local.set({
      tool_hub_auth_token: "token",
      tool_hub_account_bookmarks: [tool("a"), tool("b")],
    });
    const loading = gate();
    website.waits.set("GET bookmarks", loading.promise);
    const page = await open();
    await waitFor(() => expect(website.requests).toContain("GET bookmarks"));
    // Saved before the older answer arrives
    await act(() => page.current.toggle(tool("a")));
    await act(() => page.current.toggle(tool("c")));
    expect(website.bookmarks).toEqual(["b", "c"]);
    loading.open();
    await page.synced();
    expect(page.aliases()).toEqual(["b", "c"]);
    expect(await local.get("tool_hub_account_bookmarks")).toEqual({
      tool_hub_account_bookmarks: [tool("b"), tool("c")],
    });
  });

  it("puts a bookmark back that the website didn't change", async () => {
    website.bookmarks = ["a", "b", "c"];
    await local.set({ tool_hub_auth_token: "token" });
    const page = await open();
    await page.synced();
    website.unreachable.add("DELETE bookmarks");
    await act(() => page.current.toggle(tool("b")));
    expect(page.aliases()).toEqual(["a", "b", "c"]);
    expect(page.current.changeError).toBe("errorUnreachable");
  });

  it("ends as the last of several quick clicks left it", async () => {
    await local.set({ tool_hub_auth_token: "token" });
    const page = await open();
    await page.synced();
    const slow = gate();
    website.waits.set("POST bookmarks", slow.promise);
    let first!: Promise<void>;
    let second!: Promise<void>;
    act(() => void (first = page.current.toggle(tool("a"))));
    act(() => void (second = page.current.toggle(tool("a"))));
    await waitFor(() => expect(website.requests).toContain("POST bookmarks"));
    await new Promise((resolve) => setTimeout(resolve, 10));
    slow.open();
    await act(() => Promise.all([first, second]));
    expect(page.aliases()).toEqual([]);
    expect(website.bookmarks).toEqual([]);
  });

  it("shows what other devices changed since", async () => {
    await local.set({ tool_hub_auth_token: "token" });
    const page = await open();
    await page.synced();
    await act(() => page.current.toggle(tool("a")));
    website.bookmarks = ["b"];
    await act(() => page.current.syncNow());
    expect(page.aliases()).toEqual(["b"]);
  });

  it("disconnects once the website refuses the token", async () => {
    website.token = "another";
    await local.set({
      tool_hub_auth_token: "token",
      tool_hub_account_bookmarks: [tool("a")],
    });
    const page = await open();
    await waitFor(() =>
      expect(page.current.syncError).toBe("syncErrorExpired"),
    );
    expect(page.current.connected).toBe(false);
    expect(page.aliases()).toEqual([]);
    expect(await local.get()).toEqual({});
  });
});

describe("disconnecting", () => {
  it("revokes the token and forgets the account's bookmarks", async () => {
    website.bookmarks = ["a"];
    await local.set({ tool_hub_auth_token: "token" });
    const page = await open();
    await page.synced();
    await act(() => page.current.disconnect());
    expect(website.token).toBeNull();
    expect(page.current.connected).toBe(false);
    expect(page.aliases()).toEqual([]);
    expect(await local.get()).toEqual({});
  });

  it("works offline, and with a website that can't revoke tokens yet", async () => {
    await local.set({ tool_hub_auth_token: "token" });
    const page = await open();
    await page.synced();
    website.unreachable.add("DELETE token");
    await act(() => page.current.disconnect());
    expect(page.current.connected).toBe(false);
    expect(page.current.syncError).toBeNull();
    expect(await local.get()).toEqual({});
  });

  it("isn't undone by bookmarks still loading", async () => {
    website.bookmarks = ["a"];
    await local.set({
      tool_hub_auth_token: "token",
      tool_hub_account_bookmarks: [tool("a")],
    });
    const loading = gate();
    website.waits.set("GET bookmarks", loading.promise);
    const page = await open();
    await waitFor(() => expect(website.requests).toContain("GET bookmarks"));
    await act(() => page.current.disconnect());
    loading.open();
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(page.aliases()).toEqual([]);
    expect(page.current.connected).toBe(false);
    expect(await local.get()).toEqual({});
  });
});
