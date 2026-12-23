import { type ReactNode, useId } from "react";
import { t } from "@/lib/i18n";
import type { Tool } from "@/lib/types";
import AreaHeader from "./AreaHeader";

interface Props {
  tools: Tool[];
  /** Draws a tool by its name only */
  renderTool: (tool: Tool) => ReactNode;
}

/**
 * The tools last opened from the extension, which the Online tab shows before a
 * search. The settings menu clears them.
 */
export default function RecentToolsView({ tools, renderTool }: Props) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="d-flex flex-column flex-shrink-0 gap-2"
    >
      <AreaHeader id={titleId}>{t("recentTools")}</AreaHeader>
      <div className="tool-grid">{tools.map(renderTool)}</div>
    </section>
  );
}
