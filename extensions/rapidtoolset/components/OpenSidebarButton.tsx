import ViewSidebarOutlinedIcon from "@mui/icons-material/ViewSidebarOutlined";
import { t } from "../lib/i18n";
import { openSidebar } from "../lib/sidebar";
import type { Tool } from "../lib/types";

interface Props {
  /** The tool open in the popup, if any, which moves to the sidebar */
  tool: Tool | null;
}

/**
 * The popup header's button opening the extension in the browser's sidebar
 * (Chrome's side panel, Firefox's sidebar), square like the website's header
 * icon buttons. A tool open in the popup moves there.
 */
export default function OpenSidebarButton({ tool }: Props) {
  return (
    <button
      type="button"
      className="header-button btn-reset btn-bookmark text-light-emphasis btn-highlight rounded d-inline-flex align-items-center justify-content-center flex-shrink-0"
      style={{ width: "var(--header-button-size)" }}
      aria-label={t("openInSidebar")}
      title={t("openInSidebar")}
      onClick={() => openSidebar(tool)}
    >
      <ViewSidebarOutlinedIcon />
    </button>
  );
}
