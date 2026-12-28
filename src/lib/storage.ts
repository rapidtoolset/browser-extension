import { type Browser, browser } from "wxt/browser";
import { MAX_RECENT_TOOLS, withBookmark, withoutRepeats } from "./tool-lists";
import type { OpenToolsIn, SearchTab, Surface, Tool } from "./types";
import { getToolUrl } from "./website";

/**
 * Everything the extension keeps in `browser.storage.local`, which survives
 * updates.
 *
 * Never rename a key, or change what's stored under it: users updating would
 * lose it, and users going back to an earlier version couldn't read it. The
 * "tool_hub_" prefix dates from before the rename to RapidToolSet (Tool Hub,
 * 1.x). The sidebar came later, so its keys say "sidebar" and the popup's are
 * the original ones.
 */
const KEYS = {
  bookmarks: "tool_hub_bookmarks",
  authToken: "tool_hub_auth_token",
  accountBookmarks: "tool_hub_account_bookmarks",
  lastSynced: "tool_hub_last_synced",
  recentTools: "tool_hub_recent_tools",
  popupWarningHidden: "tool_hub_popup_warning_hidden",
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
} as const;

/** Where a click on a tool opens it until changed in the surface's settings */
export const DEFAULT_OPEN_TOOLS_IN = {
  // The popup closes, losing the tool, as soon as it loses focus
  popup: "tab",
  // The sidebar stays open
  sidebar: "sidebar",
} as const satisfies Record<Surface, OpenToolsIn>;

/** The places a surface offers: the popup all three, the sidebar a new tab or itself */
export const OPEN_TOOLS_IN_CHOICES = {
  popup: ["tab", "popup", "sidebar"],
  sidebar: ["tab", "sidebar"],
} as const satisfies Record<Surface, readonly OpenToolsIn[]>;

/**
 * One stored value. `parse` turns what is stored (`undefined` for nothing)
 * into it, so values from any earlier version, or none, read as valid.
 */
function storedValue<T>(key: string, parse: (stored: unknown) => T) {
  return {
    async get(): Promise<T> {
      return parse((await browser.storage.local.get(key))[key]);
    },
    /** Stores `value`, or removes the key for `null` */
    async set(value: T | null): Promise<void> {
      if (value === null) await browser.storage.local.remove(key);
      else await browser.storage.local.set({ [key]: value });
    },
    /** Calls `listener` whenever a page of the extension stores a value, until the returned function is called */
    watch(listener: (value: T) => void): () => void {
      const onChanged = (
        changes: Record<string, Browser.storage.StorageChange>,
        area: string,
      ) => {
        const change = changes[key];
        if (area === "local" && change) listener(parse(change.newValue));
      };
      browser.storage.onChanged.addListener(onChanged);
      return () => browser.storage.onChanged.removeListener(onChanged);
    },
  };
}

function oneOf<T>(choices: readonly T[], fallback: T) {
  return (stored: unknown): T =>
    choices.find((choice) => choice === stored) ?? fallback;
}

/**
 * A tool's alias from its URL, e.g. "qr-code-generator" from
 * https://rapidtoolset.com/en/tool/qr-code-generator.
 */
function aliasFromUrl(url: string): string | undefined {
  try {
    return new URL(url).pathname.split("/").filter(Boolean).at(-1);
  } catch {
    return undefined;
  }
}

/**
 * A stored tool, or null for anything else. Ones bookmarked before 2.0 have no
 * alias: it's in their URL. The URL is made again, as the stored one is in the
 * language the browser had then.
 */
function parseTool(stored: unknown): Tool | null {
  if (typeof stored !== "object" || stored === null) return null;
  const { alias, url, name, description } = stored as Partial<Tool>;
  const toolAlias = alias || (url && aliasFromUrl(url));
  if (!toolAlias) return null;
  return {
    alias: toolAlias,
    name: name || toolAlias,
    description: description ?? "",
    url: getToolUrl(toolAlias),
  };
}

/** Stored tools. Up to 2.0.8, one could be there twice, in two languages */
function parseTools(stored: unknown): Tool[] {
  if (!Array.isArray(stored)) return [];
  return withoutRepeats(
    stored.map(parseTool).filter((tool): tool is Tool => tool !== null),
  );
}

/**
 * Bookmarks kept on this device: all of them while no account is linked, and
 * then the ones that haven't moved to the account yet
 */
export const storedBookmarks = storedValue(KEYS.bookmarks, parseTools);

/**
 * The linked account's bookmarks as last synced, to show at once and offline.
 * Not under `bookmarks`, whose tools are added to the account. Null before the
 * first sync, as after updating from 2.0.8, which didn't keep them
 */
export const storedAccountBookmarks = storedValue(
  KEYS.accountBookmarks,
  (stored) => (stored === undefined ? null : parseTools(stored)),
);

/** The linked RapidToolSet account's token */
export const storedAuthToken = storedValue(KEYS.authToken, (stored) =>
  typeof stored === "string" ? stored : null,
);

/** When the bookmarks last synced with the account (ms) */
export const storedLastSynced = storedValue(KEYS.lastSynced, (stored) =>
  typeof stored === "number" ? stored : null,
);

/**
 * The tools last opened in the popup or the sidebar, latest first. They stay on
 * this device. Up to 2.0.10, more of them were kept
 */
export const storedRecentTools = storedValue(KEYS.recentTools, (stored) =>
  parseTools(stored).slice(0, MAX_RECENT_TOOLS),
);

/** "Don't show again" on the warning above tools opened in the popup */
export const storedPopupWarningHidden = storedValue(
  KEYS.popupWarningHidden,
  (stored) => stored === true,
);

function surfaceStorage(surface: Surface) {
  const keys = KEYS[surface];
  return {
    tab: storedValue(
      keys.tab,
      oneOf<SearchTab>(["online", "bookmarks", "sync"], "online"),
    ),
    query: storedValue(keys.query, (stored) =>
      typeof stored === "string" ? stored : "",
    ),
    /** The tool left open in the surface */
    openTool: storedValue(keys.openTool, (stored) =>
      stored ? parseTool(stored as Tool) : null,
    ),
    openToolsIn: storedValue(
      keys.openToolsIn,
      oneOf<OpenToolsIn>(
        OPEN_TOOLS_IN_CHOICES[surface],
        DEFAULT_OPEN_TOOLS_IN[surface],
      ),
    ),
  };
}

/** What each surface keeps for itself, to come back as it was left */
export const storedSurface = {
  popup: surfaceStorage("popup"),
  sidebar: surfaceStorage("sidebar"),
};

/** Bookmarks the tool on this device, or removes its bookmark. */
export async function changeLocalBookmark(
  tool: Tool,
  bookmarked: boolean,
): Promise<Tool[]> {
  const updated = withBookmark(await storedBookmarks.get(), tool, bookmarked);
  await storedBookmarks.set(updated);
  return updated;
}

/** Links the account of `token`. */
export async function linkAccount(token: string): Promise<void> {
  // Another account's, if any were left
  await storedAccountBookmarks.set(null);
  await storedAuthToken.set(token);
}

/** Forgets the linked account and what was kept of it. This device's own bookmarks stay. */
export async function forgetAccount(): Promise<void> {
  await Promise.all([
    storedAuthToken.set(null),
    storedAccountBookmarks.set(null),
    storedLastSynced.set(null),
  ]);
}
