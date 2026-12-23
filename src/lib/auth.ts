import { browser } from "wxt/browser";
import { getLocale, t } from "./i18n";
import type { Message } from "./messages";
import { WEBSITE_URL } from "./website";

/** Chrome's error when the consent page doesn't load */
const CHROME_LOAD_ERROR = "Authorization page could not be loaded.";

/**
 * Links a RapidToolSet account: shows the website's consent page in the
 * browser's sign-in window, and resolves with the token it grants.
 *
 * Runs in the background script, which pages ask with requestAuthorization():
 * Firefox closes the popup as soon as the sign-in window takes the focus, and
 * the flow would end with it.
 */
export async function authorize(): Promise<string> {
  // The website accepts each browser's fixed extension ID, one app_id per browser
  const appId =
    import.meta.env.BROWSER === "firefox"
      ? "firefox-extension"
      : "chrome-extension";

  const redirectUrl = await browser.identity
    .launchWebAuthFlow({
      url: `${WEBSITE_URL}/${getLocale()}/authorize?app_id=${appId}`,
      interactive: true,
    })
    .catch((err: unknown) => {
      // The browser's own errors, in English whatever its language. Any other one is for closing
      // the window
      const unreachable =
        err instanceof Error && err.message === CHROME_LOAD_ERROR;
      throw new Error(
        t(unreachable ? "errorUnreachable" : "syncErrorCancelled"),
        { cause: err },
      );
    });
  if (!redirectUrl) throw new Error(t("syncErrorCancelled"));

  const params = new URL(redirectUrl).searchParams;
  const error = params.get("error");
  if (error) {
    throw new Error(error === "access_denied" ? t("syncErrorDenied") : error);
  }
  const token = params.get("token");
  if (!token) throw new Error(t("syncErrorNoToken"));
  return token;
}

/**
 * Asks to send the website the account's token, which Firefox (from 140 on)
 * wants extensions to ask for before they send sign-in data. Only the first
 * time: the browser remembers the answer. Call it straight from a click
 * handler, as browsers ask only in response to a user action.
 */
export async function requestAccountDataConsent(): Promise<boolean> {
  if (import.meta.env.BROWSER !== "firefox") return true;
  const permissions = { data_collection: ["authenticationInfo"] };
  try {
    return await browser.permissions.request(
      // The extension API types are Chrome's
      permissions as Parameters<typeof browser.permissions.request>[0],
    );
  } catch {
    // An earlier Firefox, which doesn't know this. The website's consent page asks there
    return true;
  }
}

/**
 * Asks the background script to link an account (authorize()). It stores the
 * token itself: Firefox may close the popup before the answer arrives, and the
 * popup finds the token when it opens again.
 */
export async function requestAuthorization(): Promise<string> {
  const message: Message = { type: "rapidtoolset:authorize" };
  const response = (await browser.runtime.sendMessage(message)) as
    { token: string } | { error: string } | undefined;
  if (!response) throw new Error(t("syncErrorCancelled"));
  if ("error" in response) throw new Error(response.error);
  return response.token;
}
