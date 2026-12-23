import { getLocale, t } from "./i18n";
import { forgetAccount, storedAuthToken } from "./storage";
import type { RemoteBookmark, RemoteUser, Tool } from "./types";
import { WEBSITE_URL, getToolUrl } from "./website";

const REQUEST_TIMEOUT_MS = 10_000;

/** How many bookmarks the website takes at once */
const MAX_ALIASES = 200;

/**
 * The linked account's token was refused: revoked (the app was removed from
 * the account) or otherwise invalid. The account is disconnected.
 */
export class AuthRevokedError extends Error {}

interface RequestOptions extends RequestInit {
  /** The linked account's token, for its own data */
  token?: string;
}

/**
 * JSON from the website's public API at `path`, giving up after
 * REQUEST_TIMEOUT_MS. Its errors, except for `signal`'s, are in the browser's
 * language, to show as they are.
 */
async function request<T>(
  path: string,
  { token, signal, ...init }: RequestOptions = {},
): Promise<T> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  // Offline, no answer in time, or another page's instead (a Wi-Fi network's sign-in)
  const handleUnreachable = (err: unknown): never => {
    if (signal?.aborted) throw err;
    throw new Error(t("errorUnreachable"), { cause: err });
  };

  const res = await fetch(`${WEBSITE_URL}/api/public/${path}`, {
    ...init,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    headers: token
      ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }
      : undefined,
  }).catch(handleUnreachable);

  if (token && res.status === 401) {
    // Forgotten, so every page shows "Connect" instead of failing again with it. Not an account
    // linked since the request was sent
    if ((await storedAuthToken.get()) === token) await forgetAccount();
    throw new AuthRevokedError(t("syncErrorExpired"));
  }
  if (!res.ok) throw new Error(t("syncErrorRequestFailed", String(res.status)));
  return (res.json() as Promise<T>).catch(handleUnreachable);
}

/** The website's tools matching `query`, in the browser's language. */
export async function searchTools(
  query: string,
  signal?: AbortSignal,
): Promise<Tool[]> {
  const params = new URLSearchParams({ q: query, locale: getLocale() });
  const body = await request<{ tools: Tool[] }>(`search?${params}`, {
    signal,
  });
  return body.tools;
}

/** The linked account's name and email. */
export async function fetchUser(token: string): Promise<RemoteUser> {
  return (await request<{ data: RemoteUser }>("user", { token })).data;
}

/** The linked account's bookmarks, in the browser's language. */
export async function fetchBookmarks(token: string): Promise<Tool[]> {
  const params = new URLSearchParams({ locale: getLocale() });
  const body = await request<{ data?: { bookmarks?: RemoteBookmark[] } }>(
    `bookmarks?${params}`,
    { token },
  );
  return (body.data?.bookmarks ?? []).map((bookmark) => ({
    alias: bookmark.alias,
    url: getToolUrl(bookmark.alias),
    name: bookmark.name || bookmark.alias,
    description: bookmark.description || t("syncedBookmarkDescription"),
  }));
}

/** Bookmarks the tools (by alias) in the linked account. */
export async function addBookmarks(
  token: string,
  aliases: string[],
): Promise<void> {
  for (let i = 0; i < aliases.length; i += MAX_ALIASES) {
    await request("bookmarks", {
      token,
      method: "POST",
      body: JSON.stringify({ aliases: aliases.slice(i, i + MAX_ALIASES) }),
    });
  }
}

/** Removes a tool (by alias) from the linked account's bookmarks. */
export async function deleteBookmark(
  token: string,
  alias: string,
): Promise<void> {
  await request("bookmarks", {
    token,
    method: "DELETE",
    body: JSON.stringify({ alias }),
  });
}

/**
 * Makes the website refuse `token` from now on, once its account is
 * disconnected. If that fails, the user can still revoke it on the website.
 */
export async function revokeToken(token: string): Promise<void> {
  // `keepalive` sends it even if the popup closes right away
  await request("token", { token, method: "DELETE", keepalive: true });
}
