import { useEffect } from "react";
import { useBookmarks } from "@/hooks/useBookmarks";
import { useRecentTools } from "@/hooks/useRecentTools";
import { useSearch } from "@/hooks/useSearch";
import { useSurfaceState } from "@/hooks/useSurfaceState";
import { canOpenSidebar, getWindowId } from "@/lib/sidebar";
import type { Surface } from "@/lib/types";
import Header from "./Header";
import MainView from "./MainView";
import OpenSidebarButton from "./OpenSidebarButton";
import SettingsMenu from "./SettingsMenu";
import ToolView from "./ToolView";

// Browsers let popups grow to 800×600: the full height, and a width past Bootstrap's 576 px "sm"
// breakpoint, so tools opened in the popup get their wider small-screen layouts
const POPUP_SIZE = { width: 600, height: 600 };

/**
 * The extension's page: the popup, at a fixed size, or the sidebar, as large
 * as the browser makes it. The popup's header can open the sidebar, taking
 * along the tool open in the popup.
 */
export default function App({ surface }: { surface: Surface }) {
  const state = useSurfaceState(surface);
  const bookmarks = useBookmarks();
  // These are here, not in MainView, so their tools are still there after closing one
  const search = useSearch(state.tab === "online" ? state.query.trim() : "");
  const recent = useRecentTools();

  // The page's window, looked up early so the popup can open the sidebar in it right after a click
  useEffect(() => {
    void getWindowId();
  }, []);

  // A failed bookmark change stays on screen until the user moves on
  const { dismissChangeError } = bookmarks;
  useEffect(dismissChangeError, [state.tab, state.query, state.openTool]);

  let content = null;
  // Drawn once the stored state is back: the tabs would flash before a tool left open replaced
  // them, and the warning above a tool would push it down once it turned up
  if (state.restored && recent.restored) {
    content = state.openTool ? (
      <ToolView
        tool={state.openTool}
        bookmarked={bookmarks.isBookmarked(state.openTool)}
        onToggleBookmark={bookmarks.toggle}
        bookmarkError={bookmarks.changeError}
        onBack={() => state.setOpenTool(null)}
        // The popup closes as soon as it loses focus, and the tool with it; the sidebar stays
        warn={surface === "popup" && !state.popupWarningHidden}
        onHideWarning={state.hidePopupWarning}
      />
    ) : (
      <MainView
        surface={surface}
        state={state}
        bookmarks={bookmarks}
        search={search}
        recent={recent}
      />
    );
  }

  return (
    <div
      className="d-flex flex-column overflow-hidden"
      style={surface === "popup" ? POPUP_SIZE : { height: "100vh" }}
    >
      <Header>
        {surface === "popup" && canOpenSidebar() && (
          <OpenSidebarButton tool={state.openTool} />
        )}
        <SettingsMenu
          surface={surface}
          openToolsIn={state.openToolsIn}
          onOpenToolsInChange={state.setOpenToolsIn}
          onClearRecentTools={
            recent.tools.length > 0 ? recent.clear : undefined
          }
        />
      </Header>
      {content}
    </div>
  );
}
