import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { authorize } from "@/lib/auth";
import { setUpContextMenu } from "@/lib/context-menu";
import { isMessage } from "@/lib/messages";
import { linkAccount } from "@/lib/storage";

/**
 * Links an account for the popup or a sidebar (see requestAuthorization() for
 * why they can't themselves), storing the token here so it isn't lost if the
 * popup closes on the way. And runs the context menu.
 */
export default defineBackground(() => {
  setUpContextMenu();

  browser.runtime.onMessage.addListener(
    (message: unknown, _sender, sendResponse) => {
      if (!isMessage(message, "rapidtoolset:authorize")) return;

      void authorize()
        .then(async (token) => {
          await linkAccount(token);
          return { token };
        })
        .catch((err: unknown) => ({
          error: err instanceof Error ? err.message : String(err),
        }))
        .then(sendResponse);
      // Waits for sendResponse(). Returning the promise instead only works from Chrome 148 on
      return true;
    },
  );
});
