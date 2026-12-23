import { useEffect, useEffectEvent, useRef, useState } from "react";
import { browser } from "wxt/browser";
import {
  AuthRevokedError,
  addBookmarks,
  deleteBookmark,
  fetchBookmarks,
  fetchUser,
  revokeToken,
} from "@/lib/api";
import { requestAccountDataConsent, requestAuthorization } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { isMessage, notifyOtherPages } from "@/lib/messages";
import {
  changeLocalBookmark,
  forgetAccount,
  storedAccountBookmarks,
  storedAuthToken,
  storedBookmarks,
  storedLastSynced,
} from "@/lib/storage";
import {
  includesTool,
  restoreBookmark,
  withBookmark,
  withoutRepeats,
} from "@/lib/tool-lists";
import type { RemoteUser, Tool } from "@/lib/types";

/** Tells the extension's other open pages to load the bookmarks and the account again. */
function announceChange() {
  void notifyOtherPages({ type: "rapidtoolset:bookmarks-changed" });
}

/** Moves the bookmarks kept on this device, if any, to the account. */
async function moveLocalBookmarksToAccount(token: string): Promise<void> {
  const local = await storedBookmarks.get();
  if (local.length === 0) return;
  await addBookmarks(
    token,
    local.map((bookmark) => bookmark.alias),
  );
  await storedBookmarks.set(null);
}

/** A change of the account's bookmarks made here */
interface Change {
  tool: Tool;
  bookmarked: boolean;
  /** Whether the account has it */
  saved: boolean;
}

/**
 * The bookmarks, kept on this device until a RapidToolSet account is linked
 * and in the account after that, and the account. All open pages show the
 * same: each announces its changes to the others.
 */
export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState<Tool[]>([]);
  // The bookmarks without the changes the account hasn't accepted yet, which go back to these if
  // it refuses them
  const savedBookmarks = useRef<Tool[]>([]);
  // The changes, by alias, that the account hasn't accepted yet, or that the bookmarks being
  // loaded may have been read before
  const changes = useRef(new Map<string, Change>());
  // The account's changes are sent one after another, so the last one made is the one it keeps
  const sending = useRef<Promise<unknown>>(Promise.resolve());
  // Counts the times the bookmarks were loaded or the account disconnected: only the last counts
  const latestSync = useRef(0);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<RemoteUser | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  // Why linking an account, loading its bookmarks, and changing one of them last failed
  const [connectError, setConnectError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [changeError, setChangeError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  /** Shows `saved` with the changes still on their way to the account. */
  function showSavedBookmarks(saved: Tool[]) {
    savedBookmarks.current = saved;
    setBookmarks(
      [...changes.current.values()]
        .filter((change) => !change.saved)
        .reduce(
          (list, { tool, bookmarked }) => withBookmark(list, tool, bookmarked),
          saved,
        ),
    );
  }

  /** Shows no account, and this device's bookmarks. */
  async function showDisconnected() {
    latestSync.current++;
    changes.current.clear();
    setSyncing(false);
    setToken(null);
    setUser(null);
    setLastSyncedAt(null);
    showSavedBookmarks(await storedBookmarks.get());
  }

  /** A failed request's error, to show. A refused token, which the request forgot, disconnects. */
  async function handleError(err: unknown): Promise<string> {
    const message = err instanceof Error ? err.message : t("syncErrorUnknown");
    if (err instanceof AuthRevokedError) {
      await showDisconnected();
      setSyncError(message);
      announceChange();
    }
    return message;
  }

  /**
   * Moves the local bookmarks to the account, then shows the account's, and
   * keeps them to show next time. If it fails, the ones on screen stay.
   * Resolves with whether it worked.
   */
  async function sync(activeToken: string): Promise<boolean> {
    const id = ++latestSync.current;
    // The account has these, and so will the bookmarks it sends
    for (const [alias, change] of changes.current) {
      if (change.saved) changes.current.delete(alias);
    }
    setSyncing(true);
    setSyncError(null);
    try {
      await moveLocalBookmarksToAccount(activeToken);
      const [remote, account] = await Promise.all([
        fetchBookmarks(activeToken),
        fetchUser(activeToken),
      ]);
      // Loaded again, or disconnected, meanwhile
      if (id !== latestSync.current) return false;

      const saved = [...changes.current.values()]
        .filter((change) => change.saved)
        .reduce(
          (list, { tool, bookmarked }) => withBookmark(list, tool, bookmarked),
          remote,
        );
      showSavedBookmarks(saved);
      setUser(account);
      const now = Date.now();
      setLastSyncedAt(now);
      await Promise.all([
        storedAccountBookmarks.set(saved),
        storedLastSynced.set(now),
      ]);
      return true;
    } catch (err) {
      if (id === latestSync.current) setSyncError(await handleError(err));
      return false;
    } finally {
      if (id === latestSync.current) setSyncing(false);
    }
  }

  /** Loads the account and its bookmarks, or this device's: on opening, and after another page's changes */
  const load = useEffectEvent(async () => {
    const [storedToken, lastSynced, account, local] = await Promise.all([
      storedAuthToken.get(),
      storedLastSynced.get(),
      storedAccountBookmarks.get(),
      storedBookmarks.get(),
    ]);
    setConnectError(null);
    if (storedToken) {
      setToken(storedToken);
      setLastSyncedAt(lastSynced);
      // As last synced, until the account answers, or if it doesn't
      showSavedBookmarks(withoutRepeats([...(account ?? []), ...local]));
      if (account) setLoading(false);
      await sync(storedToken);
    } else {
      setSyncError(null);
      await showDisconnected();
    }
    setLoading(false);
  });

  useEffect(() => {
    void load();
    // Returns nothing, which leaves the message unanswered, as its sender expects
    const listener = (message: unknown) => {
      if (isMessage(message, "rapidtoolset:bookmarks-changed")) void load();
    };
    browser.runtime.onMessage.addListener(listener);
    return () => browser.runtime.onMessage.removeListener(listener);
  }, []);

  function isBookmarked(tool: Tool): boolean {
    return includesTool(bookmarks, tool.alias);
  }

  async function toggle(tool: Tool) {
    const bookmarked = !isBookmarked(tool);
    setChangeError(null);
    if (!token) {
      showSavedBookmarks(await changeLocalBookmark(tool, bookmarked));
      announceChange();
      return;
    }

    const change: Change = { tool, bookmarked, saved: false };
    changes.current.set(tool.alias, change);
    // On screen at once, then in the account, or back as it was if that fails
    setBookmarks((current) => withBookmark(current, tool, bookmarked));
    const request = sending.current.then(() =>
      bookmarked
        ? addBookmarks(token, [tool.alias])
        : deleteBookmark(token, tool.alias),
    );
    sending.current = request.catch(() => {});
    try {
      await request;
      // Disconnected meanwhile
      if ((await storedAuthToken.get()) !== token) return;
      change.saved = true;
      savedBookmarks.current = withBookmark(
        savedBookmarks.current,
        tool,
        bookmarked,
      );
      await storedAccountBookmarks.set(savedBookmarks.current);
      announceChange();
    } catch (err) {
      setChangeError(await handleError(err));
      // Not if it was changed again since, or the account was disconnected
      if (changes.current.get(tool.alias) !== change) return;
      changes.current.delete(tool.alias);
      setBookmarks((current) =>
        restoreBookmark(current, tool.alias, savedBookmarks.current),
      );
    }
  }

  async function connect() {
    setConnecting(true);
    setConnectError(null);
    setSyncError(null);
    try {
      // First, as it has to come straight from the click
      if (!(await requestAccountDataConsent())) {
        throw new Error(t("syncErrorDenied"));
      }
      // Stored by the background script
      const newToken = await requestAuthorization();
      setToken(newToken);
      // Shows the account's bookmarks, this device's included, right away
      await sync(newToken);
      announceChange();
    } catch (err) {
      setConnectError(
        err instanceof Error ? err.message : t("syncErrorConnectFailed"),
      );
    } finally {
      setConnecting(false);
    }
  }

  async function disconnect() {
    const oldToken = token;
    await forgetAccount();
    setSyncError(null);
    await showDisconnected();
    announceChange();
    // Last: it's disconnected here whether or not the website answers
    if (oldToken) await revokeToken(oldToken).catch(() => {});
  }

  /** The Sync tab's "Sync now", whose result the other open pages then load too */
  async function syncNow() {
    if (token && (await sync(token))) announceChange();
  }

  return {
    bookmarks,
    /** Whether the bookmarks are loading, with none to show yet */
    loading: loading || (syncing && bookmarks.length === 0),
    isBookmarked,
    toggle,
    connected: !!token,
    user,
    connecting,
    syncing,
    connectError,
    /** The bookmarks shown aren't the account's, or not its latest, because of it */
    syncError,
    /** The bookmark is back as it was before the change */
    changeError,
    dismissChangeError: () => setChangeError(null),
    lastSyncedAt,
    connect,
    disconnect,
    syncNow,
  };
}

export type Bookmarks = ReturnType<typeof useBookmarks>;
