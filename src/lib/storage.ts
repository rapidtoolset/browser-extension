import { browser } from "wxt/browser";
import type { OpenToolsIn, SearchTab, Surface, Tool } from "./types";

// NOTE: these key names intentionally keep the original "tool_hub_*" prefix
// from before the extension was renamed to "RapidToolSet". Changing them
// would orphan existing users' bookmarks/settings, since browser.storage.local
// persists across extension updates but nothing migrates data between key
// names automatically.
const BOOKMARKS_KEY = "tool_hub_bookmarks";
const POPUP_WARNING_HIDDEN_KEY = "tool_hub_popup_warning_hidden";
const AUTH_TOKEN_KEY = "tool_hub_auth_token";
const LAST_SYNCED_KEY = "tool_hub_last_synced";

/**
 * Keys of the state each surface keeps for itself, so the popup and the
 * sidebar each come back as they were left: the popup's are the original keys,
 * the sidebar's (added later) say "sidebar"
 */
const SURFACE_KEYS = {
  popup: {
    tab: "tool_hub_tab",
    query: "tool_hub_query",
    openTool: "tool_hub_open_tool",
    openToolsIn: "tool_hub_open_tools_in",
  },
  sidebar: {
    tab: "tool_hub_sidebar_tab",
    query: "tool_hub_sidebar_query",
    openTool: "tool_hub_sidebar_open_tool",
    openToolsIn: "tool_hub_sidebar_open_tools_in",
  },
} as const satisfies Record<Surface, Record<string, string>>;

/**
 * Where a click on a tool opens it until changed in the settings: the website
 * in a new tab from the popup, which closes (and loses the tool) as soon as it
 * loses focus, and the sidebar itself from the sidebar, which stays open
 */
export const DEFAULT_OPEN_TOOLS_IN = {
  popup: "tab",
  sidebar: "sidebar",
} as const satisfies Record<Surface, OpenToolsIn>;

/** Load the surface's last selected tab from storage. */
export async function loadTab(surface: Surface): Promise<SearchTab> {
  const key = SURFACE_KEYS[surface].tab;
  const val = (await browser.storage.local.get(key))[key];
  return val === "online" || val === "bookmarks" || val === "sync"
    ? val
    : "online";
}

/** Persist the surface's selected tab. */
export async function saveTab(surface: Surface, tab: SearchTab): Promise<void> {
  await browser.storage.local.set({ [SURFACE_KEYS[surface].tab]: tab });
}

/** Load the surface's last search query from storage. */
export async function loadQuery(surface: Surface): Promise<string> {
  const key = SURFACE_KEYS[surface].query;
  const val = (await browser.storage.local.get(key))[key];
  return typeof val === "string" ? val : "";
}

/** Persist the surface's search query. */
export async function saveQuery(
  surface: Surface,
  query: string,
): Promise<void> {
  await browser.storage.local.set({ [SURFACE_KEYS[surface].query]: query });
}

/** Load the tool left open in the surface, if any. */
export async function loadOpenTool(surface: Surface): Promise<Tool | null> {
  const key = SURFACE_KEYS[surface].openTool;
  return (
    ((await browser.storage.local.get(key))[key] as Tool | undefined) ?? null
  );
}

/** Persist the tool open in the surface, or forget it (null) once it's closed. */
export async function saveOpenTool(
  surface: Surface,
  tool: Tool | null,
): Promise<void> {
  const key = SURFACE_KEYS[surface].openTool;
  if (tool) {
    await browser.storage.local.set({ [key]: tool });
  } else {
    await browser.storage.local.remove(key);
  }
}

/** Load where a click on a tool in the surface opens it (DEFAULT_OPEN_TOOLS_IN unless changed in its settings). */
export async function loadOpenToolsIn(surface: Surface): Promise<OpenToolsIn> {
  const key = SURFACE_KEYS[surface].openToolsIn;
  const val = (await browser.storage.local.get(key))[key];
  // The popup offers all three places, the sidebar a new tab or itself
  const choices: readonly OpenToolsIn[] =
    surface === "popup" ? ["tab", "popup", "sidebar"] : ["tab", "sidebar"];
  return (
    choices.find((choice) => choice === val) ?? DEFAULT_OPEN_TOOLS_IN[surface]
  );
}

/** Persist where a click on a tool in the surface opens it. */
export async function saveOpenToolsIn(
  surface: Surface,
  value: OpenToolsIn,
): Promise<void> {
  await browser.storage.local.set({
    [SURFACE_KEYS[surface].openToolsIn]: value,
  });
}

/** Whether the warning above tools opened in the popup was turned off ("Don't show again"). */
export async function loadPopupWarningHidden(): Promise<boolean> {
  const result = await browser.storage.local.get(POPUP_WARNING_HIDDEN_KEY);
  return result[POPUP_WARNING_HIDDEN_KEY] === true;
}

/** Turn off the warning above tools opened in the popup for good. */
export async function savePopupWarningHidden(): Promise<void> {
  await browser.storage.local.set({ [POPUP_WARNING_HIDDEN_KEY]: true });
}

/** Load all bookmarked tools from storage. */
export async function loadBookmarks(): Promise<Tool[]> {
  const result = await browser.storage.local.get(BOOKMARKS_KEY);
  return (result[BOOKMARKS_KEY] as Tool[] | undefined) ?? [];
}

/** Persist the full bookmarks list. */
async function saveBookmarks(bookmarks: Tool[]): Promise<void> {
  await browser.storage.local.set({ [BOOKMARKS_KEY]: bookmarks });
}

/** Add a tool to bookmarks. No-op if already bookmarked (matched by url). */
export async function addBookmark(tool: Tool): Promise<Tool[]> {
  const bookmarks = await loadBookmarks();
  if (bookmarks.some((b) => b.url === tool.url)) return bookmarks;
  bookmarks.push(tool);
  await saveBookmarks(bookmarks);
  return bookmarks;
}

/** Remove a tool from bookmarks by url. */
export async function removeBookmark(url: string): Promise<Tool[]> {
  const bookmarks = (await loadBookmarks()).filter((b) => b.url !== url);
  await saveBookmarks(bookmarks);
  return bookmarks;
}

/** Clear all locally-stored bookmarks (used once bookmarks are synced to a remote account). */
export async function clearBookmarks(): Promise<void> {
  await browser.storage.local.remove(BOOKMARKS_KEY);
}

/** Load the stored RapidToolSet bearer token, if connected. */
export async function loadAuthToken(): Promise<string | null> {
  const result = await browser.storage.local.get(AUTH_TOKEN_KEY);
  return typeof result[AUTH_TOKEN_KEY] === "string"
    ? result[AUTH_TOKEN_KEY]
    : null;
}

/** Persist the RapidToolSet bearer token. */
export async function saveAuthToken(token: string): Promise<void> {
  await browser.storage.local.set({ [AUTH_TOKEN_KEY]: token });
}

/** Remove the stored RapidToolSet bearer token (disconnects sync). */
export async function clearAuthToken(): Promise<void> {
  await browser.storage.local.remove(AUTH_TOKEN_KEY);
}

/** Load the timestamp (ms) of the last successful sync. */
export async function loadLastSyncedAt(): Promise<number | null> {
  const result = await browser.storage.local.get(LAST_SYNCED_KEY);
  return typeof result[LAST_SYNCED_KEY] === "number"
    ? result[LAST_SYNCED_KEY]
    : null;
}

/** Persist the timestamp (ms) of the last successful sync. */
export async function saveLastSyncedAt(timestamp: number): Promise<void> {
  await browser.storage.local.set({ [LAST_SYNCED_KEY]: timestamp });
}
