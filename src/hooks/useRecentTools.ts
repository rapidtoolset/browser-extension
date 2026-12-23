import { useEffect, useRef, useState } from "react";
import { browser } from "wxt/browser";
import { storedRecentTools } from "@/lib/storage";
import { withRecentTool } from "@/lib/tool-lists";
import type { Tool } from "@/lib/types";

/** The tools last opened from the extension, latest first, which the Online tab shows before a search. */
export function useRecentTools() {
  // Null until they're back from storage, so the page isn't drawn without them first
  const [tools, setTools] = useState<Tool[] | null>(null);
  const privateWindow = useRef(false);

  useEffect(() => {
    void storedRecentTools.get().then(setTools);
    void browser.windows.getCurrent().then((window) => {
      privateWindow.current = window.incognito;
    });
    // The popup and sidebars can be open at once
    return storedRecentTools.watch(setTools);
  }, []);

  /** Shows and stores them, right away: opening a tab closes the popup. */
  function change(updated: Tool[]) {
    setTools(updated);
    void storedRecentTools.set(updated);
  }

  return {
    restored: tools !== null,
    tools: tools ?? [],
    /** Puts a tool being opened first, but not one opened in a private window. */
    markUsed(tool: Tool) {
      if (!privateWindow.current) change(withRecentTool(tools ?? [], tool));
    },
    clear() {
      change([]);
    },
  };
}

export type RecentTools = ReturnType<typeof useRecentTools>;
