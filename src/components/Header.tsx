import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { WEBSITE_URL } from "@/lib/website";

// The website's logo bolt, from src/components/brand-icon/brand-bolt.ts in
// rapid-tool-set: copy both values from there when the logo changes
const BOLT_WIDTH = 62.23;
const BOLT_PATH =
  "M36.22 1.25A170.43 170.43 0 0 0 0.46 54.44Q-1.19 58.31 3.01 58.51A170.43 170.43 0 0 0 19.96 58.45Q23.02 58.29 22.69 61.34A170.43 170.43 0 0 0 22.58 97.54Q23.02 101.76 26 98.75A170.43 170.43 0 0 0 61.76 45.56Q63.41 41.69 59.21 41.49A170.43 170.43 0 0 0 42.26 41.55Q39.2 41.71 39.53 38.66A170.43 170.43 0 0 0 39.64 2.46Q39.21 -1.76 36.22 1.25Z";
const BOLT_HEIGHT = 28;

/**
 * Header of the popup or the sidebar, styled like the website's (its
 * src/components/header): the logo, linking to the website, at the start and
 * `children` (the header's buttons) at the end. It's dark in both themes, so
 * the logo and the buttons are on the dark theme (`data-bs-theme`). The header
 * itself isn't: a button's menu is inside it, in the page's theme.
 */
export default function Header({ children }: { children: ReactNode }) {
  return (
    <header className="extension-header d-flex justify-content-between">
      <a
        data-bs-theme="dark"
        href={`${WEBSITE_URL}/`}
        target="_blank"
        rel="noopener noreferrer"
        className="extension-logo d-flex align-items-center min-w-0 ps-3 text-dark-emphasis text-decoration-none text-nowrap"
      >
        {/* Inline, so it takes the text color and follows the theme */}
        <svg
          width={(BOLT_HEIGHT * BOLT_WIDTH) / 100}
          height={BOLT_HEIGHT}
          viewBox={`0 0 ${BOLT_WIDTH} 100`}
          aria-hidden="true"
          className="flex-shrink-0"
        >
          <path fill="currentColor" d={BOLT_PATH} />
        </svg>
        <span className="extension-logo-text">
          <span className="extension-logo-name">
            RAPIDTOOLSET<span className="text-muted">.COM</span>
          </span>
          <span className="extension-logo-tagline">{t("tagline")}</span>
        </span>
      </a>
      <div className="header-buttons d-flex flex-shrink-0">{children}</div>
    </header>
  );
}
