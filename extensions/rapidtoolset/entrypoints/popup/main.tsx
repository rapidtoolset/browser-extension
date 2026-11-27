import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/bootstrap/index.scss";
import "@/styles/extension/index.scss";
import App from "./App.tsx";
import { getLocale, loadDateFnsLocale } from "../../lib/i18n";
import { isRtlLocale } from "../../lib/locales";

// One stylesheet serves both directions: its left and right are logical
// properties, which follow the page's direction (src/styles/bootstrap)
const locale = getLocale();
document.documentElement.lang = locale;
document.documentElement.dir = isRtlLocale(locale) ? "rtl" : "ltr";

/** Loads the date-fns locale for the language, then renders. */
async function render() {
  await loadDateFnsLocale();

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

// Not a top-level await: the date-fns locale chunks import from this module's
// chunk, which can't finish loading while it waits for them
render();
