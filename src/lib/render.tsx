import "@/styles/bootstrap/index.scss";
import "@/styles/extension/index.scss";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "@/components/App";
import { getLocale, loadDateFnsLocale } from "./i18n";
import type { Surface } from "./types";

/** Renders the popup or the sidebar in the browser's language. */
export function renderApp(surface: Surface): void {
  const locale = getLocale();
  document.documentElement.lang = locale;
  // One stylesheet serves both directions: its left and right are logical
  // properties, which follow the page's direction (src/styles/bootstrap)
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";

  // Not a top-level await in the page's script: the date-fns locale chunks
  // import from the chunks that script loads, which can't finish loading
  // while it waits for them
  void loadDateFnsLocale().then(() => {
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <App surface={surface} />
      </StrictMode>,
    );
  });
}
