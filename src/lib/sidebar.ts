import { browser } from "wxt/browser";
import { notifyOtherPages } from "./messages";
import { storedSurface } from "./storage";
import type { Tool } from "./types";

/** Firefox's sidebar API, which the extension API types (Chrome's) leave out */
interface SidebarAction {
  open(): Promise<void>;
}

const sidebarAction = (
  browser as typeof browser & { sidebarAction?: SidebarAction }
).sidebarAction;

/**
 * Whether the popup can open the sidebar: with Firefox's `sidebarAction`
 * (desktop) or Chrome's `sidePanel.open()` (Chrome 116). Without either, the
 * sidebar is still in the browser's own sidebar menu.
 */
export function canOpenSidebar(): boolean {
  return (
    typeof sidebarAction?.open === "function" ||
    typeof browser.sidePanel?.open === "function"
  );
}

let windowId: Promise<number | undefined> | undefined;

/**
 * The browser window this page is in: the one the popup opened from, or the
 * one whose sidebar this is. Looked up once.
 */
export function getWindowId(): Promise<number | undefined> {
  windowId ??= browser.windows.getCurrent().then((window) => window.id);
  return windowId;
}

/**
 * Opens the sidebar in the popup's window, then closes the popup. With a
 * `tool`, the tool moves there: the sidebar shows it, and the popup, which
 * may have had it open, opens on its list next time.
 *
 * Browsers open the sidebar only in response to a user action, so call it
 * straight from a click handler: Firefox needs the call within the handler,
 * Chrome a moment after it (time to look up the window, which the popup does
 * ahead with getWindowId()).
 */
export function openSidebar(tool?: Tool | null): void {
  // Saved first, as the sidebar starts loading: one opening now restores the
  // tool from storage, one already open gets it in a message
  const handedOver = tool
    ? Promise.all([
        storedSurface.sidebar.openTool.set(tool),
        storedSurface.popup.openTool.set(null),
        getWindowId().then((id) =>
          notifyOtherPages({
            type: "rapidtoolset:show-tool",
            tool,
            windowId: id,
          }),
        ),
      ])
    : undefined;

  // Firefox's right away, Chrome's once the window is known
  const opened = sidebarAction
    ? sidebarAction.open()
    : getWindowId().then((id) => {
        if (id === undefined)
          throw new Error("No window to open the sidebar in");
        return browser.sidePanel.open({ windowId: id });
      });

  Promise.all([opened, handedOver]).then(
    () => window.close(),
    (error: unknown) => console.error("Couldn't open the sidebar:", error),
  );
}
