import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/bootstrap/index.scss";
import "@/styles/extension/index.scss";
import { getLocale, loadDateFnsLocale } from "./i18n";
import { isRtlLocale } from "./locales";

/**
 * Renders one of the extension's pages (the popup or the sidebar) in the
 * browser's language, once the date-fns locale for it has loaded.
 */
export function renderPage(page: ReactNode): void {
  // One stylesheet serves both directions: its left and right are logical
  // properties, which follow the page's direction (src/styles/bootstrap)
  const locale = getLocale();
  document.documentElement.lang = locale;
  document.documentElement.dir = isRtlLocale(locale) ? "rtl" : "ltr";

  // Not a top-level await in the page's script: the date-fns locale chunks
  // import from the chunks that script loads, which can't finish loading
  // while it waits for them
  void loadDateFnsLocale().then(() => {
    createRoot(document.getElementById("root")!).render(
      <StrictMode>{page}</StrictMode>,
    );
  });
}
