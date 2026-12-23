import classNames from "classnames";
import type { Bookmarks } from "@/hooks/useBookmarks";
import type { RecentTools } from "@/hooks/useRecentTools";
import type { Search } from "@/hooks/useSearch";
import type { SurfaceState } from "@/hooks/useSurfaceState";
import { t } from "@/lib/i18n";
import { canOpenSidebar, openSidebar } from "@/lib/sidebar";
import type { SearchTab, Surface, Tool } from "@/lib/types";
import { getSuggestToolUrl } from "@/lib/website";
import EmptyState from "./EmptyState";
import ErrorAlert from "./ErrorAlert";
import {
  BookmarkAddOutlinedIcon,
  BookmarkIcon,
  CloseIcon,
  CloudIcon,
  LanguageIcon,
  SearchIcon,
  SearchOffIcon,
  TravelExploreIcon,
} from "./icons";
import LoadingMessage from "./LoadingMessage";
import RecentToolsView from "./RecentToolsView";
import Spinner from "./Spinner";
import SyncView from "./SyncView";
import { TabPanel, Tabs } from "./Tabs";
import ToolCard from "./ToolCard";

const TABS_ID = "rapidtoolset-tabs";

/** Icons beside the tabs' labels at 1.25em, as the website sizes icons in text */
const TAB_ICON_STYLE = { fontSize: "1.25em" };

/** The search field's icons at the website's size (its SearchBar) */
const SEARCH_ICON_STYLE = { fontSize: "1.55em" };

/** A tab's scrolling list of tools. Chrome's scrollbar takes 8px of its padding; Firefox's overlays it */
const TOOL_LIST_CLASS = classNames(
  "scroll-area d-flex flex-column flex-grow-1 min-h-0 gap-3",
  { "scrollbar-gutter": import.meta.env.BROWSER !== "firefox" },
);

interface Props {
  /** Where the view is open: the popup or the sidebar */
  surface: Surface;
  state: SurfaceState;
  bookmarks: Bookmarks;
  search: Search;
  recent: RecentTools;
}

/** The tabs: searching the website's tools, the bookmarks, and syncing them with an account. */
export default function MainView(props: Props) {
  const { surface, state, bookmarks, search, recent } = props;
  const { tab, query } = state;
  const trimmedQuery = query.trim();
  const isSearchMode = tab === "online" && trimmedQuery.length > 0;
  // The Bookmarks tab's search filters them by name and description
  const filter = trimmedQuery.toLowerCase();
  const shownBookmarks = bookmarks.bookmarks.filter(
    (tool) =>
      tool.name.toLowerCase().includes(filter) ||
      tool.description.toLowerCase().includes(filter),
  );
  // Beside the bookmarks (or the search results' bookmark buttons) they're about
  const bookmarksError =
    bookmarks.changeError ?? (tab === "bookmarks" ? bookmarks.syncError : null);
  const showSpinner =
    (tab === "online" && search.searching) ||
    (tab === "bookmarks" && bookmarks.loading);

  // A click on a tool card opens the tool here (in the popup or the sidebar showing this view), in
  // the sidebar from the popup (where the browser lets it open the sidebar), or, by its link, on
  // the website in a new tab
  const openTool =
    state.openToolsIn === surface
      ? state.setOpenTool
      : state.openToolsIn === "sidebar" &&
          surface === "popup" &&
          canOpenSidebar()
        ? openSidebar
        : undefined;

  const renderTool = (tool: Tool, compact = false) => (
    <ToolCard
      key={tool.alias}
      tool={tool}
      compact={compact}
      bookmarked={bookmarks.isBookmarked(tool)}
      onToggleBookmark={bookmarks.toggle}
      onOpen={openTool}
      onUse={recent.markUsed}
    />
  );

  // What a search found, for screen readers, which don't notice the list changing
  let searchResult = "";
  if (isSearchMode && !search.searching && search.searched) {
    searchResult =
      search.results.length > 0
        ? t("toolsFound", String(search.results.length))
        : t("emptyNoToolsFound", trimmedQuery);
  }

  return (
    <div className="d-flex flex-column flex-grow-1 min-h-0 gap-3 p-3">
      <Tabs
        id={TABS_ID}
        activeTab={tab}
        onTabChange={(key) => state.setTab(key as SearchTab)}
        items={[
          {
            key: "online",
            label: t("tabOnline"),
            icon: <LanguageIcon style={TAB_ICON_STYLE} />,
          },
          {
            key: "bookmarks",
            label: t("tabBookmarks"),
            icon: <BookmarkIcon style={TAB_ICON_STYLE} />,
          },
          {
            key: "sync",
            label: t("tabSync"),
            icon: <CloudIcon style={TAB_ICON_STYLE} />,
          },
        ]}
      />

      {tab !== "sync" && (
        <div className="search-bar rounded p-2 d-flex align-items-center border flex-shrink-0">
          {/* Material icons leave space around their glyph, so the paddings here and on the
              clear button are smaller than the spinner's */}
          <div className="ps-1 d-flex">
            <SearchIcon className="text-muted" style={SEARCH_ICON_STYLE} />
          </div>
          <input
            autoFocus
            type="text"
            spellCheck={false}
            className="form-control border-0 bg-transparent shadow-none"
            placeholder={
              tab === "online"
                ? t("searchPlaceholderOnline")
                : t("searchPlaceholderBookmarks")
            }
            value={query}
            onChange={(e) => state.setQuery(e.target.value)}
            aria-label={t("searchAriaLabel")}
          />
          {showSpinner ? (
            <div className="pe-2 ps-1 flex-shrink-0 d-flex">
              <Spinner className="text-muted" />
            </div>
          ) : (
            query && (
              <button
                type="button"
                onClick={() => state.setQuery("")}
                aria-label={t("clearSearch")}
                className="btn btn-link text-muted px-1 py-0 border-0 flex-shrink-0 d-flex"
              >
                <CloseIcon style={SEARCH_ICON_STYLE} />
              </button>
            )
          )}
        </div>
      )}

      <div role="status" className="visually-hidden">
        {searchResult}
      </div>
      {tab === "online" && search.error && (
        <ErrorAlert className="flex-shrink-0">{search.error}</ErrorAlert>
      )}
      {tab !== "sync" && bookmarksError && (
        <ErrorAlert className="flex-shrink-0">{bookmarksError}</ErrorAlert>
      )}

      <TabPanel
        tabsId={TABS_ID}
        value="online"
        activeValue={tab}
        className={TOOL_LIST_CLASS}
      >
        {!isSearchMode &&
          !search.searching &&
          (recent.tools.length > 0 ? (
            <RecentToolsView
              tools={recent.tools}
              renderTool={(tool) => renderTool(tool, true)}
            />
          ) : (
            <EmptyState
              icon={<TravelExploreIcon />}
              title={t("emptyOnlinePrompt")}
            />
          ))}

        {isSearchMode &&
          !search.searching &&
          !search.error &&
          search.searched &&
          search.results.length === 0 && (
            // As on the website, a tool that isn't there can be suggested, on its feedback page
            <EmptyState
              icon={<SearchOffIcon />}
              title={t("emptyNoToolsFound", trimmedQuery)}
            >
              <a
                href={getSuggestToolUrl(trimmedQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary mt-2"
              >
                {t("suggestTool")}
              </a>
            </EmptyState>
          )}

        {search.results.map((tool) => renderTool(tool))}
      </TabPanel>

      <TabPanel
        tabsId={TABS_ID}
        value="bookmarks"
        activeValue={tab}
        className={TOOL_LIST_CLASS}
      >
        {bookmarks.loading ? (
          <LoadingMessage />
        ) : shownBookmarks.length === 0 ? (
          // Not after failing to load the account's bookmarks, of which there may be some
          !bookmarks.syncError && (
            <EmptyState
              icon={<BookmarkAddOutlinedIcon />}
              title={
                trimmedQuery
                  ? t("emptyBookmarksNoMatch")
                  : t("emptyBookmarksNone")
              }
              description={trimmedQuery ? undefined : t("emptyBookmarksCta")}
            />
          )
        ) : (
          shownBookmarks.map((tool) => renderTool(tool))
        )}
      </TabPanel>

      <TabPanel
        tabsId={TABS_ID}
        value="sync"
        activeValue={tab}
        className="d-flex flex-column flex-grow-1 min-h-0"
      >
        <SyncView account={bookmarks} />
      </TabPanel>
    </div>
  );
}
