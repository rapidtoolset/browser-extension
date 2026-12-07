import { browser } from "wxt/browser";
import type { Tool } from "./types";

/**
 * Runtime message telling the extension's other open pages (the popup, the
 * sidebars of other windows) that the bookmarks or the linked account changed,
 * so they load them again. The popup only lives while it has focus, but the
 * sidebar stays open beside it.
 */
export const BOOKMARKS_CHANGED_MESSAGE = "rapidtoolset:bookmarks-changed";

/** Runtime message from the popup asking the sidebar of its window to show a tool. */
export const SHOW_TOOL_MESSAGE = "rapidtoolset:show-tool";

export interface ShowToolMessage {
  type: typeof SHOW_TOOL_MESSAGE;
  tool: Tool;
  /** The popup's window: other windows' sidebars ignore the message */
  windowId: number | undefined;
}

/** Whether `message` (received by `runtime.onMessage`) is one of type `type`. */
export function isMessage<T extends { type: string }>(
  message: unknown,
  type: T["type"],
): message is T {
  return (
    !!message &&
    typeof message === "object" &&
    (message as { type?: unknown }).type === type
  );
}

/**
 * Sends a message to the extension's other open pages, and its background
 * script, which ignores it. None of them answers, and there may be no page to
 * receive it, so the browser's complaints about that are dropped.
 */
export async function sendToOtherPages(
  message: { type: typeof BOOKMARKS_CHANGED_MESSAGE } | ShowToolMessage,
): Promise<void> {
  try {
    await browser.runtime.sendMessage(message);
  } catch {
    // No receiver
  }
}
