import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { browser } from "wxt/browser";
import { getLocale, t } from "./i18n";
import {
  BOOKMARKS_CHANGED_MESSAGE,
  SHOW_TOOL_MESSAGE,
  isMessage,
  sendToOtherPages,
  type ShowToolMessage,
} from "./messages";
import { getWindowId } from "./sidebar";
import type { RemoteUser, SearchTab, Surface, Tool } from "./types";
import {
  addBookmark,
  clearAuthToken,
  clearBookmarks,
  loadAuthToken,
  loadBookmarks,
  loadLastSyncedAt,
  loadOpenTool,
  loadPopupWarningHidden,
  loadQuery,
  loadTab,
  removeBookmark,
  saveAuthToken,
  saveLastSyncedAt,
  saveOpenTool,
  savePopupWarningHidden,
  saveQuery,
  saveTab,
} from "./storage";
import {
  AuthRevokedError,
  deleteRemoteBookmark,
  extractAlias,
  fetchRemoteBookmarks,
  fetchRemoteUser,
  requestAuthorization,
  searchTools,
  toBookmarkTool,
  upsertRemoteBookmarks,
} from "./sync";

const DEBOUNCE_MS = 400;

/**
 * Pushes any locally-stored bookmarks to the server, then clears them from local storage.
 * Older locally-stored bookmarks don't have an alias field, so it's extracted from the
 * tool URL instead.
 */
async function migrateLocalBookmarksToRemote(token: string): Promise<void> {
  const local = await loadBookmarks();
  if (local.length === 0) return;

  const localAliases = local.map((b) => b.alias || extractAlias(b.url));
  await upsertRemoteBookmarks(token, localAliases);
  await clearBookmarks();
}

/** Tells the extension's other open pages to load the bookmarks and account again. */
function announceBookmarksChanged() {
  void sendToOtherPages({ type: BOOKMARKS_CHANGED_MESSAGE });
}

/**
 * State of the extension's view in `surface` (the popup or the sidebar): its
 * own tab, search and open tool, and the bookmarks and account it shares with
 * the other surface.
 */
export function useRapidToolSet(surface: Surface) {
  const [bookmarks, setBookmarks] = useState<Tool[]>([]);
  const [searchResults, setSearchResults] = useState<Tool[]>([]);
  const [query, _setQuery] = useState("");
  const [tab, _setTab] = useState<SearchTab>("online");

  const setQuery = useCallback(
    (q: string) => {
      _setQuery(q);
      saveQuery(surface, q);
    },
    [surface],
  );

  const setTab = useCallback(
    (t: SearchTab) => {
      _setTab(t);
      saveTab(surface, t);
    },
    [surface],
  );

  // The tool shown inside the popup or the sidebar instead of the tabs, kept for the next time
  // it opens
  const [openTool, _setOpenTool] = useState<Tool | null>(null);

  const setOpenTool = useCallback(
    (tool: Tool | null) => {
      _setOpenTool(tool);
      saveOpenTool(surface, tool);
    },
    [surface],
  );

  // "Don't show again" on the warning above a tool open in the popup
  const [popupWarningHidden, setPopupWarningHidden] = useState(false);

  const hidePopupWarning = useCallback(() => {
    setPopupWarningHidden(true);
    savePopupWarningHidden();
  }, []);

  // Whether the tab, query and tool the popup or sidebar was left with are back, so the view
  // isn't drawn without them first (the tabs would flash before a tool left open replaces them,
  // and the warning above a tool would push it down once it turned up)
  const [restored, setRestored] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [loadingBookmarks, setLoadingBookmarks] = useState(true);
  const [hasSearched, setHasSearched] = useState(false);

  const [authToken, setAuthToken] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [remoteUser, setRemoteUser] = useState<RemoteUser | null>(null);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortController = useRef<AbortController | null>(null);

  useEffect(() => {
    Promise.all([
      loadTab(surface),
      loadQuery(surface),
      loadOpenTool(surface),
      loadPopupWarningHidden(),
    ]).then(([savedTab, savedQuery, savedTool, warningHidden]) => {
      _setTab(savedTab);
      _setQuery(savedQuery);
      _setOpenTool(savedTool);
      setPopupWarningHidden(warningHidden);
      setRestored(true);
    });
    loadLastSyncedAt().then(setLastSyncedAt);

    loadAuthToken().then(async (token) => {
      setAuthToken(token);
      if (token) {
        await sync(token, { fallbackOnError: true });
        setLoadingBookmarks(false);
      } else {
        const local = await loadBookmarks();
        setBookmarks(local);
        setLoadingBookmarks(false);
      }
    });
  }, [surface]);

  // Another of the extension's pages changed the bookmarks or the account: the sidebar stays open
  // while the popup comes and goes, and each window can have a sidebar
  const reload = useEffectEvent(async () => {
    const token = await loadAuthToken();
    setAuthToken(token);
    if (token) {
      await sync(token, { fallbackOnError: true });
    } else {
      setRemoteUser(null);
      setLastSyncedAt(null);
      setSyncError(null);
      setBookmarks(await loadBookmarks());
    }
  });

  useEffect(() => {
    // Returns nothing, which leaves the message unanswered (as the sender expects)
    const listener = (message: unknown) => {
      if (isMessage(message, BOOKMARKS_CHANGED_MESSAGE)) void reload();
    };
    browser.runtime.onMessage.addListener(listener);
    return () => browser.runtime.onMessage.removeListener(listener);
  }, []);

  // The popup can send the sidebar of its window a tool to show (openSidebar()); one opening for
  // it restores the tool from storage instead
  useEffect(() => {
    if (surface !== "sidebar") return;

    const listener = (message: unknown) => {
      if (!isMessage<ShowToolMessage>(message, SHOW_TOOL_MESSAGE)) return;
      void getWindowId().then((windowId) => {
        if (message.windowId === windowId) _setOpenTool(message.tool);
      });
    };
    browser.runtime.onMessage.addListener(listener);
    return () => browser.runtime.onMessage.removeListener(listener);
  }, [surface]);

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    if (tab !== "online" || !query.trim()) {
      abortController.current?.abort();
      abortController.current = null;
      setSearchResults([]);
      setSearchError(null);
      setHasSearched(false);
      setIsSearching(false);
      return;
    }

    debounceTimer.current = setTimeout(async () => {
      abortController.current?.abort();
      abortController.current = new AbortController();

      setIsSearching(true);
      setSearchError(null);

      try {
        const data = await searchTools(
          query.trim(),
          getLocale(),
          abortController.current.signal,
        );
        setSearchResults(data.tools);
        setHasSearched(true);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setSearchError(
          err instanceof Error ? err.message : t("searchErrorUnknown"),
        );
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [query, tab]);

  const filteredBookmarks =
    tab === "bookmarks" && query.trim()
      ? bookmarks.filter((b) => {
          const q = query.trim().toLowerCase();
          return (
            b.name.toLowerCase().includes(q) ||
            b.description.toLowerCase().includes(q)
          );
        })
      : bookmarks;

  const isBookmarked = useCallback(
    (url: string) => bookmarks.some((b) => b.url === url),
    [bookmarks],
  );

  /**
   * Records a failed request's error, additionally resetting auth state if the token was revoked
   * (which request() has removed from storage, so the other open pages disconnect too).
   */
  const handleRequestError = useCallback((err: unknown) => {
    setSyncError(err instanceof Error ? err.message : t("syncErrorUnknown"));
    if (err instanceof AuthRevokedError) {
      setAuthToken(null);
      setRemoteUser(null);
      announceBookmarksChanged();
    }
  }, []);

  const toggleBookmark = useCallback(
    async (tool: Tool) => {
      if (authToken) {
        const alias = tool.alias || extractAlias(tool.url);
        if (isBookmarked(tool.url)) {
          setBookmarks((prev) => prev.filter((b) => b.url !== tool.url));
          deleteRemoteBookmark(authToken, alias).then(
            announceBookmarksChanged,
            handleRequestError,
          );
        } else {
          setBookmarks((prev) => [...prev, tool]);
          upsertRemoteBookmarks(authToken, [alias]).then(
            announceBookmarksChanged,
            handleRequestError,
          );
        }
        return;
      }

      if (isBookmarked(tool.url)) {
        const updated = await removeBookmark(tool.url);
        setBookmarks(updated);
      } else {
        const updated = await addBookmark(tool);
        setBookmarks(updated);
      }
      announceBookmarksChanged();
    },
    [isBookmarked, authToken],
  );

  /**
   * Pushes any local bookmarks to the server, then replaces local state with the server's list.
   * Resolves with whether it succeeded.
   */
  const sync = useCallback(
    async (
      tokenOverride?: string,
      options?: { fallbackOnError?: boolean },
    ): Promise<boolean> => {
      const activeToken = tokenOverride ?? authToken;
      if (!activeToken) return false;

      setSyncing(true);
      setSyncError(null);
      try {
        await migrateLocalBookmarksToRemote(activeToken);

        const [remote, user] = await Promise.all([
          fetchRemoteBookmarks(activeToken, getLocale()),
          fetchRemoteUser(activeToken),
        ]);
        setBookmarks(remote.map((b) => toBookmarkTool(b, getLocale())));
        setRemoteUser(user);

        const now = Date.now();
        await saveLastSyncedAt(now);
        setLastSyncedAt(now);
        return true;
      } catch (err) {
        handleRequestError(err);
        if (options?.fallbackOnError) {
          const local = await loadBookmarks();
          setBookmarks(local);
        }
        return false;
      } finally {
        setSyncing(false);
      }
    },
    [authToken, handleRequestError],
  );

  /** The Sync tab's "Sync now", whose result the other open pages then load too. */
  const syncNow = useCallback(async () => {
    if (await sync()) announceBookmarksChanged();
  }, [sync]);

  const connect = useCallback(async () => {
    setConnecting(true);
    setSyncError(null);
    try {
      const token = await requestAuthorization();
      await saveAuthToken(token);
      setAuthToken(token);
      // Automatically sync (push local bookmarks + pull the account's remote list/profile)
      // as soon as the account is linked, so the UI reflects the account's real state right away.
      await sync(token);
      announceBookmarksChanged();
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : t("syncErrorConnectFailed"),
      );
    } finally {
      setConnecting(false);
    }
  }, [sync]);

  const disconnect = useCallback(async () => {
    await clearAuthToken();
    setAuthToken(null);
    setLastSyncedAt(null);
    setSyncError(null);
    setRemoteUser(null);
    const local = await loadBookmarks();
    setBookmarks(local);
    announceBookmarksChanged();
  }, []);

  const isSearchMode = tab === "online" && query.trim().length > 0;

  return {
    bookmarks: filteredBookmarks,
    searchResults,
    query,
    tab,
    isSearching,
    isSearchMode,
    hasSearched,
    searchError,
    loadingBookmarks,
    setQuery,
    setTab,
    restored,
    openTool,
    setOpenTool,
    popupWarningHidden,
    hidePopupWarning,
    isBookmarked,
    toggleBookmark,
    connected: !!authToken,
    connecting,
    syncing,
    syncError,
    lastSyncedAt,
    remoteUser,
    connect,
    disconnect,
    syncNow,
  };
}

export type RapidToolSet = ReturnType<typeof useRapidToolSet>;
