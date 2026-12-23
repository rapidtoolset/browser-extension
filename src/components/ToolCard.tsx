import { useCallback, useEffect, useRef, useState } from "react";
import classNames from "classnames";
import { t } from "@/lib/i18n";
import type { Tool } from "@/lib/types";
import BookmarkButton from "./BookmarkButton";
import ToolLink, { type ToolActions } from "./ToolLink";

interface Props extends ToolActions {
  tool: Tool;
  /** Leaves out the description */
  compact?: boolean;
  bookmarked: boolean;
  onToggleBookmark: (tool: Tool) => void;
}

/** A tool in a list: its name, opening it, its description and its bookmark. */
export default function ToolCard(props: Props) {
  const { tool, compact, bookmarked, onToggleBookmark } = props;
  const { onOpen, onUse } = props;
  const [expanded, setExpanded] = useState(false);
  const [clamped, setClamped] = useState(false);
  const descRef = useRef<HTMLParagraphElement>(null);

  const checkClamp = useCallback(() => {
    const el = descRef.current;
    if (el) setClamped(el.scrollHeight > el.clientHeight + 1);
  }, []);

  useEffect(() => {
    checkClamp();
  }, [tool.description, checkClamp]);

  return (
    <div
      className={classNames(
        "bg-body-tertiary rounded d-flex gap-2 flex-shrink-0",
        compact ? "align-items-center px-3 py-2" : "align-items-start p-3",
      )}
    >
      <div className="min-w-0 flex-grow-1">
        {/* Balancing applies to the block around the (inline) link */}
        <div className="text-balance">
          <ToolLink tool={tool} onOpen={onOpen} onUse={onUse} />
        </div>
        {!compact && (
          <p
            ref={descRef}
            className={classNames("text-muted small text-balance mt-1 mb-0", {
              "line-clamp-2": !expanded,
            })}
          >
            {tool.description}
          </p>
        )}
        {(clamped || expanded) && (
          // .btn-reset inherits its font, so the wrapper sets the size
          <div className="small mt-1">
            <button
              type="button"
              className="btn-reset content-link content-link--standalone fw-medium"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? t("showLess") : t("showMore")}
            </button>
          </div>
        )}
      </div>
      <BookmarkButton
        bookmarked={bookmarked}
        onToggle={() => onToggleBookmark(tool)}
      />
    </div>
  );
}
