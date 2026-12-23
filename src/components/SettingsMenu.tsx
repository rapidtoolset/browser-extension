import type { ReactNode } from "react";
import classNames from "classnames";
import { useTheme } from "@/hooks/useTheme";
import { t } from "@/lib/i18n";
import { canOpenSidebar } from "@/lib/sidebar";
import { OPEN_TOOLS_IN_CHOICES } from "@/lib/storage";
import type { OpenToolsIn, Surface } from "@/lib/types";
import HeaderDropdown from "./HeaderDropdown";
import {
  BrightnessAutoOutlinedIcon,
  DarkModeOutlinedIcon,
  DeleteOutlinedIcon,
  type IconComponent,
  OpenInNewIcon,
  SettingsOutlinedIcon,
  ViewSidebarOutlinedIcon,
  WbSunnyOutlinedIcon,
  WebAssetOutlinedIcon,
} from "./icons";

const THEMES = [
  { value: "light", labelKey: "themeLight", Icon: WbSunnyOutlinedIcon },
  { value: "dark", labelKey: "themeDark", Icon: DarkModeOutlinedIcon },
  {
    value: "system",
    labelKey: "themeSystem",
    Icon: BrightnessAutoOutlinedIcon,
  },
] as const;

const OPEN_TOOLS_IN = {
  tab: { labelKey: "openToolsInTab", Icon: OpenInNewIcon },
  popup: { labelKey: "openToolsInPopup", Icon: WebAssetOutlinedIcon },
  sidebar: { labelKey: "openToolsInSidebar", Icon: ViewSidebarOutlinedIcon },
} as const;

interface Props {
  /** Where the menu is: the popup or the sidebar */
  surface: Surface;
  openToolsIn: OpenToolsIn;
  onOpenToolsInChange: (value: OpenToolsIn) => void;
  /** Left out while there are no recently used tools to clear */
  onClearRecentTools?: () => void;
}

/** Icons beside the menu's items */
const ITEM_ICON = {
  className: "text-body-secondary",
  style: { fontSize: "1.25rem" },
};

/**
 * The header's settings menu: the color theme, where a click on a tool opens it,
 * and clearing the recently used tools.
 */
export default function SettingsMenu({
  surface,
  openToolsIn,
  onOpenToolsInChange,
  onClearRecentTools,
}: Props) {
  const { theme, setTheme } = useTheme();
  // The popup offers the sidebar only where the browser lets it open it
  const openToolsInChoices = OPEN_TOOLS_IN_CHOICES[surface].filter(
    (choice) =>
      choice !== "sidebar" || surface === "sidebar" || canOpenSidebar(),
  );

  return (
    <HeaderDropdown
      triggerContent={<SettingsOutlinedIcon />}
      ariaLabel={t("settings")}
    >
      {(close) => (
        <>
          <SettingsGroup label={t("settingsTheme")}>
            {THEMES.map(({ value, labelKey, Icon }) => (
              <SettingsOption
                key={value}
                checked={theme === value}
                Icon={Icon}
                onSelect={() => {
                  setTheme(value);
                  close();
                }}
              >
                {t(labelKey)}
              </SettingsOption>
            ))}
          </SettingsGroup>
          <MenuDivider />
          <SettingsGroup label={t("settingsOpenTools")}>
            {openToolsInChoices.map((choice) => {
              const { labelKey, Icon } = OPEN_TOOLS_IN[choice];
              return (
                <SettingsOption
                  key={choice}
                  checked={openToolsIn === choice}
                  Icon={Icon}
                  onSelect={() => {
                    onOpenToolsInChange(choice);
                    close();
                  }}
                >
                  {t(labelKey)}
                </SettingsOption>
              );
            })}
          </SettingsGroup>
          {onClearRecentTools && (
            <>
              <MenuDivider />
              <li role="none">
                <button
                  type="button"
                  role="menuitem"
                  className="dropdown-item d-flex align-items-center gap-2"
                  onClick={() => {
                    onClearRecentTools();
                    close();
                  }}
                >
                  <DeleteOutlinedIcon {...ITEM_ICON} />
                  {t("clearRecentTools")}
                </button>
              </li>
            </>
          )}
        </>
      )}
    </HeaderDropdown>
  );
}

/**
 * A line between the menu's parts. With the headings' padding, it leaves as much
 * space above it as below it, a little more than between options.
 */
function MenuDivider() {
  return (
    <li role="none">
      <hr className="dropdown-divider" style={{ margin: "0.75rem 0" }} />
    </li>
  );
}

/** A setting in the menu: a heading over its options. */
function SettingsGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <li role="none">
      {/* Screen readers get the label from the group's aria-label. Half of Bootstrap's padding
          above evens out the menu's top and bottom edges; the full padding below keeps the heading
          as far from a highlighted first option as the divider is from a highlighted last one */}
      <div className="dropdown-header pt-1 pb-2" aria-hidden="true">
        {label}
      </div>
      <ul role="group" aria-label={label} className="list-unstyled mb-0">
        {children}
      </ul>
    </li>
  );
}

interface SettingsOptionProps {
  checked: boolean;
  Icon: IconComponent;
  onSelect: () => void;
  children: ReactNode;
}

/** One of a setting's options, highlighted while it's the chosen one. */
function SettingsOption({
  checked,
  Icon,
  onSelect,
  children,
}: SettingsOptionProps) {
  return (
    <li role="none">
      <button
        type="button"
        role="menuitemradio"
        aria-checked={checked}
        className={classNames("dropdown-item d-flex align-items-center gap-2", {
          active: checked,
        })}
        onClick={onSelect}
      >
        <Icon {...ITEM_ICON} />
        {children}
      </button>
    </li>
  );
}
