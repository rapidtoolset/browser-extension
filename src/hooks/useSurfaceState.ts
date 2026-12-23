import { useEffect, useState } from "react";
import { browser } from "wxt/browser";
import { isMessage } from "@/lib/messages";
import { getWindowId } from "@/lib/sidebar";
import {
  DEFAULT_OPEN_TOOLS_IN,
  storedPopupWarningHidden,
  storedSurface,
} from "@/lib/storage";
import type { OpenToolsIn, SearchTab, Surface, Tool } from "@/lib/types";

/**
 * What the popup or the sidebar keeps for itself, and comes back with: its
 * tab, search, open tool and "Open tools" setting.
 */
export function useSurfaceState(surface: Surface) {
  const stored = storedSurface[surface];
  // Whether the stored state is back, so the page isn't drawn without it first
  const [restored, setRestored] = useState(false);
  const [tab, setTabState] = useState<SearchTab>("online");
  const [query, setQueryState] = useState("");
  // The tool shown in the page instead of its tabs
  const [openTool, setOpenToolState] = useState<Tool | null>(null);
  const [openToolsIn, setOpenToolsInState] = useState<OpenToolsIn>(
    DEFAULT_OPEN_TOOLS_IN[surface],
  );
  const [popupWarningHidden, setPopupWarningHiddenState] = useState(false);

  useEffect(() => {
    void Promise.all([
      stored.tab.get(),
      stored.query.get(),
      stored.openTool.get(),
      stored.openToolsIn.get(),
      storedPopupWarningHidden.get(),
    ]).then(([tab, query, openTool, openToolsIn, warningHidden]) => {
      setTabState(tab);
      setQueryState(query);
      setOpenToolState(openTool);
      setOpenToolsInState(openToolsIn);
      setPopupWarningHiddenState(warningHidden);
      setRestored(true);
    });
  }, [stored]);

  // The popup can send the sidebar of its window a tool to show (openSidebar()), which it has
  // stored already; a sidebar opening for it restores the tool from storage instead
  useEffect(() => {
    if (surface !== "sidebar") return;
    const listener = (message: unknown) => {
      if (!isMessage(message, "rapidtoolset:show-tool")) return;
      void getWindowId().then((windowId) => {
        if (message.windowId === windowId) setOpenToolState(message.tool);
      });
    };
    browser.runtime.onMessage.addListener(listener);
    return () => browser.runtime.onMessage.removeListener(listener);
  }, [surface]);

  return {
    restored,
    tab,
    setTab(value: SearchTab) {
      setTabState(value);
      void stored.tab.set(value);
    },
    query,
    setQuery(value: string) {
      setQueryState(value);
      void stored.query.set(value);
    },
    openTool,
    /** Shows a tool in the page, or its tabs again (`null`) */
    setOpenTool(tool: Tool | null) {
      setOpenToolState(tool);
      void stored.openTool.set(tool);
    },
    openToolsIn,
    setOpenToolsIn(value: OpenToolsIn) {
      setOpenToolsInState(value);
      void stored.openToolsIn.set(value);
    },
    /** Whether "Don't show again" was clicked on the warning above tools opened in the popup */
    popupWarningHidden,
    hidePopupWarning() {
      setPopupWarningHiddenState(true);
      void storedPopupWarningHidden.set(true);
    },
  };
}

export type SurfaceState = ReturnType<typeof useSurfaceState>;
