import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import ViewSidebarOutlinedIcon from "@mui/icons-material/ViewSidebarOutlined";
import WebAssetOutlinedIcon from "@mui/icons-material/WebAssetOutlined";
import { SettingsGroup, SettingsOption } from "@/components/SettingsMenu";
import { t } from "../lib/i18n";
import { canOpenSidebar } from "../lib/sidebar";
import type { OpenToolsIn, Surface } from "../lib/types";

const OPTIONS = {
  tab: { labelKey: "openToolsInTab", Icon: OpenInNewOutlinedIcon },
  popup: { labelKey: "openToolsInPopup", Icon: WebAssetOutlinedIcon },
  sidebar: { labelKey: "openToolsInSidebar", Icon: ViewSidebarOutlinedIcon },
} as const;

/**
 * The places the surface offers: the popup a new tab, itself, and the sidebar
 * where the browser lets it open it; the sidebar a new tab or itself.
 */
function getChoices(surface: Surface): OpenToolsIn[] {
  if (surface === "sidebar") return ["tab", "sidebar"];
  return canOpenSidebar() ? ["tab", "popup", "sidebar"] : ["tab", "popup"];
}

interface Props {
  /** Where the settings menu is open: the popup or the sidebar */
  surface: Surface;
  value: OpenToolsIn;
  onChange: (value: OpenToolsIn) => void;
}

/** Settings menu group choosing where a click on a tool opens it. */
export default function OpenToolsSetting({ surface, value, onChange }: Props) {
  return (
    <SettingsGroup label={t("settingsOpenTools")}>
      {getChoices(surface).map((choice) => {
        const { labelKey, Icon } = OPTIONS[choice];
        return (
          <SettingsOption
            key={choice}
            checked={value === choice}
            Icon={Icon}
            onSelect={() => onChange(choice)}
          >
            {t(labelKey)}
          </SettingsOption>
        );
      })}
    </SettingsGroup>
  );
}
