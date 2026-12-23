import { useEffect, useState } from "react";
import { searchTools } from "@/lib/api";
import { t } from "@/lib/i18n";
import type { Tool } from "@/lib/types";

/** How long typing pauses before the search runs */
const DEBOUNCE_MS = 400;

/** The website's tools matching `query` as it's typed; none for an empty one. */
export function useSearch(query: string) {
  // The last search's answer, on screen until the next one's
  const [answer, setAnswer] = useState<{ query: string; tools: Tool[] } | null>(
    null,
  );
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!query) {
      setAnswer(null);
      setError(null);
      setSearching(false);
      return;
    }

    // Aborted when the query changes, so only the latest search shows
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      setError(null);
      try {
        const tools = await searchTools(query, controller.signal);
        setAnswer({ query, tools });
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : t("searchErrorUnknown"));
        setAnswer(null);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return {
    results: answer?.tools ?? [],
    searching,
    /** Whether `results` are for `query`, not an earlier one or none */
    searched: answer?.query === query,
    error,
  };
}

export type Search = ReturnType<typeof useSearch>;
