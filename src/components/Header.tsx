import type { ReactNode } from "react";
import { t } from "@/lib/i18n";

const SITE = "rapidtoolset.com";

// The website's logo bolt, from src/components/brand-icon/brand-bolt.ts in
// rapid-tool-set: copy both values from there when the logo changes
const BOLT_WIDTH = 62.23;
const BOLT_PATH =
  "M36.22 1.25A170.43 170.43 0 0 0 0.46 54.44Q-1.19 58.31 3.01 58.51A170.43 170.43 0 0 0 19.96 58.45Q23.02 58.29 22.69 61.34A170.43 170.43 0 0 0 22.58 97.54Q23.02 101.76 26 98.75A170.43 170.43 0 0 0 61.76 45.56Q63.41 41.69 59.21 41.49A170.43 170.43 0 0 0 42.26 41.55Q39.2 41.71 39.53 38.66A170.43 170.43 0 0 0 39.64 2.46Q39.21 -1.76 36.22 1.25Z";
const BOLT_HEIGHT = 30;

/**
 * Header of the popup or the sidebar, styled like the website's navbar: the
 * brand at the start, `children` (its buttons) at the end.
 */
export default function Header({ children }: { children: ReactNode }) {
  // The translation decides where the site goes ("by X", "X tarafından")
  const [bylineStart, bylineEnd] = t("headerByline", SITE).split(SITE);

  return (
    <header className="extension-header shadow d-flex align-items-center gap-3 px-3">
      {/* The bolt is centred on both lines, a little shorter than they are (33 px from the name's
          capitals to the byline's baseline in common system fonts). Same 0.75rem gap as the
          website's header */}
      <div
        className="d-flex align-items-center min-w-0"
        style={{ gap: "0.75rem" }}
      >
        {/* Inline, so it takes the text color and follows the theme */}
        <span className="text-dark-emphasis d-flex">
          <svg
            width={(BOLT_HEIGHT * BOLT_WIDTH) / 100}
            height={BOLT_HEIGHT}
            viewBox={`0 0 ${BOLT_WIDTH} 100`}
            aria-hidden="true"
            className="flex-shrink-0"
          >
            <path fill="currentColor" d={BOLT_PATH} />
          </svg>
        </span>
        <div className="d-flex flex-column gap-1 min-w-0">
          {/* The English brand name stays "RAPIDTOOLSET" when uppercased,
              where Turkish rules would make it "RAPİDTOOLSET" */}
          <span
            lang="en"
            className="extension-header-name h5 mb-0 text-dark-emphasis text-truncate"
          >
            {t("extName")}
          </span>
          <span className="small lh-1 text-body-tertiary text-truncate">
            {bylineStart}
            <a
              href={`https://${SITE}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="link-secondary text-decoration-none"
            >
              {SITE}
            </a>
            {bylineEnd}
          </span>
        </div>
      </div>

      {/* As far apart as the website's header buttons */}
      <div className="ms-auto d-flex align-items-center gap-3">{children}</div>
    </header>
  );
}
