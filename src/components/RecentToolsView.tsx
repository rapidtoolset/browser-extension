import { useId } from "react";
import { t } from "@/lib/i18n";
import type { Tool } from "@/lib/types";
import ToolLink, { type ToolActions } from "./ToolLink";

interface Props extends ToolActions {
  tools: Tool[];
}

/**
 * The tools last opened from the extension, in the box the website's homepage
 * has for them (its RecentTools). The Online tab shows it before a search, and
 * the settings menu clears it.
 */
export default function RecentToolsView({ tools, onOpen, onUse }: Props) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="recent-tools flex-shrink-0 m-auto bg-body-tertiary rounded text-center"
    >
      <h2
        id={titleId}
        className="recent-tools-title mb-2 text-dark-emphasis text-uppercase text-balance"
      >
        {t("welcomeBackTitle")}
      </h2>
      <p className="mb-4 text-muted text-balance">{t("welcomeBackText")}</p>
      <ul className="list-unstyled mb-0 d-flex flex-column gap-3">
        {tools.map((tool) => (
          <li key={tool.alias}>
            <ToolLink
              tool={tool}
              onOpen={onOpen}
              onUse={onUse}
              className="recent-tools-link d-block rounded text-start text-dark-emphasis text-uppercase text-truncate fw-extrabold"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
