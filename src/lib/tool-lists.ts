import type { Tool } from "./types";

/*
 * Lists of tools: the bookmarks and the recently used ones. A tool is the same
 * one by its alias. Its URL has the browser's language in it, which can change.
 */

/** `tools` without the repeats of any, keeping the first of each. */
export function withoutRepeats(tools: Tool[]): Tool[] {
  const aliases = new Set<string>();
  return tools.filter(({ alias }) => {
    if (aliases.has(alias)) return false;
    aliases.add(alias);
    return true;
  });
}

export function includesTool(tools: Tool[], alias: string): boolean {
  return tools.some((tool) => tool.alias === alias);
}

/** `bookmarks` with `tool` among them, last if it's new, or not. */
export function withBookmark(
  bookmarks: Tool[],
  tool: Tool,
  bookmarked: boolean,
): Tool[] {
  if (!bookmarked) return bookmarks.filter(({ alias }) => alias !== tool.alias);
  return includesTool(bookmarks, tool.alias) ? bookmarks : [...bookmarks, tool];
}

/**
 * `shown` with the bookmark of the tool `alias` back as it is in `saved`,
 * there (in its old place) or not.
 */
export function restoreBookmark(
  shown: Tool[],
  alias: string,
  saved: Tool[],
): Tool[] {
  const others = shown.filter((tool) => tool.alias !== alias);
  const index = saved.findIndex((tool) => tool.alias === alias);
  const bookmark = saved[index];
  return bookmark ? others.toSpliced(index, 0, bookmark) : others;
}

/** How many recently used tools are kept: as many as the website's homepage shows */
export const MAX_RECENT_TOOLS = 3;

/** `recent`, latest first, once `tool` is used. */
export function withRecentTool(recent: Tool[], tool: Tool): Tool[] {
  return withoutRepeats([tool, ...recent]).slice(0, MAX_RECENT_TOOLS);
}
