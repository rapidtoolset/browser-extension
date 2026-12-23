/** A tab of the main view */
export type SearchTab = "online" | "bookmarks" | "sync";

/**
 * Where the extension's view is open: the popup of its toolbar button, or the
 * browser's sidebar (Chrome's side panel). Each keeps its own tab, search, open
 * tool and "Open tools" setting.
 */
export type Surface = "popup" | "sidebar";

/**
 * Where a click on a tool opens it, a setting of each surface: the website in
 * a new tab, or the tool inside the popup or the sidebar.
 */
export type OpenToolsIn = "tab" | "popup" | "sidebar";

/** A tool, as the website's search API returns it */
export interface Tool {
  /** Its name in the website's URLs and API, e.g. "qr-code-generator" */
  alias: string;
  name: string;
  description: string;
  /** Its page on the website */
  url: string;
}

/** The linked account, from GET /api/public/user */
export interface RemoteUser {
  name: string | null;
  email: string;
}

/** A bookmark of the linked account, from GET /api/public/bookmarks */
export interface RemoteBookmark {
  alias: string;
  name: string;
  description: string;
}
