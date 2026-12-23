/** Active search tab */
export type SearchTab = "online" | "bookmarks" | "sync";

/**
 * Where the extension's view is open: the popup of its toolbar button, or the
 * browser's sidebar (Chrome's side panel). Each keeps its own tab, search, open
 * tool and "open tools" setting.
 */
export type Surface = "popup" | "sidebar";

/**
 * Where a click on a tool opens it (a setting of each surface): the website in
 * a new tab, or the tool inside the popup or the sidebar. The popup offers all
 * three, the sidebar a new tab or itself.
 */
export type OpenToolsIn = "tab" | "popup" | "sidebar";

/** A single tool returned from the search API */
export interface Tool {
  alias: string;
  name: string;
  description: string;
  url: string;
}

/** Response shape from GET /api/tools/search */
export interface ToolSearchResponse {
  locale: string;
  total: number;
  tools: Tool[];
}

/** User info returned by GET /api/public/user */
export interface RemoteUser {
  name: string | null;
  email: string;
}

/** A single bookmark entry returned by GET /api/public/bookmarks */
export interface RemoteBookmark {
  alias: string;
  name: string;
  description: string;
}
