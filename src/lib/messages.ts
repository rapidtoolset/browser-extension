import { browser } from "wxt/browser";
import type { Tool } from "./types";

/** Messages between the extension's pages (the popup, sidebars) and its background script */
export type Message =
  /** A page asks the background script to link an account (requestAuthorization()) */
  | { type: "rapidtoolset:authorize" }
  /**
   * The bookmarks or the linked account changed: the other open pages load
   * them again. The popup comes and goes, but sidebars stay open beside it.
   */
  | { type: "rapidtoolset:bookmarks-changed" }
  /** The popup asks the sidebar of its window to show a tool (openSidebar()) */
  | {
      type: "rapidtoolset:show-tool";
      tool: Tool;
      /** The popup's window: other windows' sidebars ignore the message */
      windowId: number | undefined;
    };

/** Whether `message`, received by `runtime.onMessage`, is a message of type `type`. */
export function isMessage<T extends Message["type"]>(
  message: unknown,
  type: T,
): message is Extract<Message, { type: T }> {
  return (
    typeof message === "object" &&
    message !== null &&
    (message as { type?: unknown }).type === type
  );
}

/**
 * Tells the extension's other open pages, and its background script, which
 * ignores it. None of them answers, and there may be none, so the browser's
 * complaint about that is dropped.
 */
export async function notifyOtherPages(
  message: Exclude<Message, { type: "rapidtoolset:authorize" }>,
): Promise<void> {
  try {
    await browser.runtime.sendMessage(message);
  } catch {
    // No page to receive it
  }
}
