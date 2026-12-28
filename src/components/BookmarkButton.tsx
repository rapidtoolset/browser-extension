import classNames from "classnames";
import { t } from "@/lib/i18n";
import { BookmarkIcon } from "./icons";

interface Props {
  bookmarked: boolean;
  onToggle: () => void;
  /** In the bar above an open tool: shaped like the buttons around it */
  inToolBar?: boolean;
}

/** Bookmark toggle of a tool, in the accent color while the tool is bookmarked. */
export default function BookmarkButton({
  bookmarked,
  onToggle,
  inToolBar = false,
}: Props) {
  const label = bookmarked ? t("removeBookmark") : t("addBookmark");

  return (
    <button
      type="button"
      className={classNames(
        inToolBar
          ? "header-button"
          : "btn-reset btn-bookmark p-2 rounded flex-shrink-0 d-inline-flex",
        { "text-body-tertiary": !bookmarked },
      )}
      style={bookmarked ? { color: "var(--bs-primary)" } : undefined}
      aria-label={label}
      title={label}
      onClick={onToggle}
    >
      <BookmarkIcon />
    </button>
  );
}
