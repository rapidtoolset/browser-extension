import { t } from "@/lib/i18n";
import { openSidebar } from "@/lib/sidebar";
import type { Tool } from "@/lib/types";
import { SidebarIcon } from "./icons";

interface Props {
  /** The tool open in the popup, if any, which moves to the sidebar */
  tool: Tool | null;
}

/**
 * The popup header's button opening the extension in the browser's sidebar
 * (Chrome's side panel, Firefox's sidebar). A tool open in the popup moves
 * there.
 */
export default function OpenSidebarButton({ tool }: Props) {
  return (
    <button
      type="button"
      data-bs-theme="dark"
      className="header-button"
      aria-label={t("openInSidebar")}
      title={t("openInSidebar")}
      onClick={() => openSidebar(tool)}
    >
      <SidebarIcon />
    </button>
  );
}
