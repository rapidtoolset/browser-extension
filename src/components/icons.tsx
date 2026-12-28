import type { CSSProperties, JSX } from "react";
import classNames from "classnames";

interface IconProps {
  className?: string;
  style?: CSSProperties;
}

export type IconComponent = (props: IconProps) => JSX.Element;

/**
 * An icon as large as its `font-size`, 1.5rem by default, in the text's color
 * (.icon in src/styles/extension/_helpers.scss). Hidden from screen readers.
 * `drawing` is the outline to fill, or elements where that isn't enough.
 */
function icon(drawing: string | JSX.Element): IconComponent {
  return function Icon({ className, style }) {
    return (
      <svg
        className={classNames("icon", className)}
        style={style}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        {typeof drawing === "string" ? <path d={drawing} /> : drawing}
      </svg>
    );
  };
}

// The icons are one set in the style of the website's (rapid-tool-set's
// src/components/solid-icons): solid, as tall as the bookmark (18 of the grid's
// 24), with its round corners and no thin parts. Lines are about 3 thick, gaps
// 1.5. The cross, the magnifier, the warning, the gear, the sun and the A are
// that folder's. The bookmark, the cloud and the moon are Google's Material
// Icons (Apache License 2.0), as @mui/icons-material (MIT) draws them, and so
// are the shapes of the gear, the A and the warning's triangle. The rest are
// own drawings.
//
// Shapes that touch are one path. Drawn apart, or filled and outlined, they
// paint some spots twice, which are darker in a see-through color like the
// muted text's

/** Lines with round ends */
const lines = (d: string, width = 3) => (
  <path
    d={d}
    fill="none"
    stroke="currentColor"
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

/** An outline to fill, the ones inside it cut out */
const cutOut = (d: string) => <path fillRule="evenodd" d={d} />;

/**
 * The website's magnifier with `hole` cut out of its lens. The lens and the
 * handle go counterclockwise, so `hole` goes clockwise.
 */
const magnifier = (hole: string) =>
  `M10.25 3a7.25 7.25 0 1 0 0 14.5 7.25 7.25 0 1 0 0-14.5zM15.53 13.27l-2.26 2.26 5 5a1.598 1.598 0 0 0 2.26-2.26z${hole}`;

export const ArrowBackIcon = icon(
  lines("M11.2 5.3 4.6 12l6.6 6.7M5 12h14.4", 3.2),
);
export const BookmarkIcon = icon(
  "M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2",
);
export const BookmarkAddIcon = icon(
  cutOut(
    "M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2M10.9 6.9a1.1 1.1 0 0 1 2.2 0v2.3h2.3a1.1 1.1 0 0 1 0 2.2h-2.3v2.3a1.1 1.1 0 0 1-2.2 0v-2.3H8.6a1.1 1.1 0 0 1 0-2.2h2.3z",
  ),
);
export const BrightnessAutoIcon = icon(
  "M11.01 12.56H13l-1-3.14zm7.87-3.4V6.83c0-.95-.77-1.72-1.72-1.72h-2.31L13.2 3.49a1.7 1.7 0 0 0-2.43 0L9.15 5.12H6.84c-.95 0-1.72.77-1.72 1.72v2.31L3.49 10.8a1.7 1.7 0 0 0 0 2.43l1.63 1.64v2.3c0 .95.77 1.72 1.72 1.72h2.31l1.64 1.63c.67.67 1.76.67 2.43 0l1.64-1.63h2.3c.95 0 1.72-.77 1.72-1.72v-2.31l1.63-1.64c.67-.67.67-1.76 0-2.43zm-5.08 5.76-.42-1.2h-2.76l-.42 1.2a.76.76 0 1 1-1.44-.5l2.1-5.9c.17-.5.62-.82 1.14-.82s.97.33 1.15.8l2.1 5.9a.76.76 0 0 1-.72 1.03.75.75 0 0 1-.73-.5",
);
export const CloseIcon = icon(
  <path
    transform="rotate(45 12 12)"
    d="M4 10.4h16a1 1 0 0 1 1 1v1.2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-1.2a1 1 0 0 1 1-1zM11.4 3h1.2a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-1.2a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"
  />,
);
export const CloudIcon = icon(
  <path
    transform="translate(1.68 1.68) scale(.86)"
    d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96"
  />,
);
export const DarkModeIcon = icon(
  "M11.01 3.05C6.51 3.54 3 7.36 3 12c0 4.97 4.03 9 9 9 4.63 0 8.45-3.5 8.95-8 .09-.79-.78-1.42-1.54-.95-.84.54-1.84.85-2.91.85-2.98 0-5.4-2.42-5.4-5.4 0-1.06.31-2.06.84-2.89.45-.67-.04-1.63-.93-1.56",
);
export const DeleteIcon = icon(
  "M9.6 3h4.8c.55 0 1 .45 1 1v.4H19c.55 0 1 .45 1 1v1.2c0 .55-.45 1-1 1H5c-.55 0-1-.45-1-1V5.4c0-.55.45-1 1-1h3.6V4c0-.55.45-1 1-1M6 9.1h12c.28 0 .5.22.5.5V19c0 1.1-.9 2-2 2h-9c-1.1 0-2-.9-2-2V9.6c0-.28.22-.5.5-.5",
);
export const LanguageIcon = icon(
  "M15.04 7.67C14.75 6.21 13.86 3 12 3C10.14 3 9.25 6.21 8.96 7.67A.4 .4 0 0 0 9.35 8.15H14.65A.4 .4 0 0 0 15.04 7.67zM7.56 7.85C8.11 5.72 8.94 4.58 9.21 4.22A.4 .4 0 0 0 8.75 3.61A9 9 0 0 0 4.18 7.55A.4 .4 0 0 0 4.52 8.15H7.17A.4 .4 0 0 0 7.56 7.85zM16.44 7.85C15.89 5.72 15.06 4.58 14.79 4.22A.4 .4 0 0 1 15.25 3.61A9 9 0 0 1 19.82 7.55A.4 .4 0 0 1 19.48 8.15H16.83A.4 .4 0 0 1 16.44 7.85zM14.97 9.65A.4 .4 0 0 1 15.37 10.02C15.48 11.32 15.48 12.68 15.37 13.98A.4 .4 0 0 1 14.97 14.35H9.03A.4 .4 0 0 1 8.63 13.98C8.52 12.68 8.52 11.32 8.63 10.02A.4 .4 0 0 1 9.03 9.65zM6.76 9.65H3.62A.4 .4 0 0 0 3.23 9.96A9 9 0 0 0 3.23 14.04A.4 .4 0 0 0 3.62 14.35H6.76A.4 .4 0 0 0 7.15 13.91C7.02 12.65 7.02 11.35 7.15 10.09A.4 .4 0 0 0 6.76 9.65zM17.24 9.65H20.38A.4 .4 0 0 1 20.77 9.96A9 9 0 0 1 20.77 14.04A.4 .4 0 0 1 20.38 14.35H17.24A.4 .4 0 0 1 16.85 13.91C16.98 12.65 16.98 11.35 16.85 10.09A.4 .4 0 0 1 17.24 9.65zM15.04 16.33C14.75 17.79 13.86 21 12 21C10.14 21 9.25 17.79 8.96 16.33A.4 .4 0 0 1 9.35 15.85H14.65A.4 .4 0 0 1 15.04 16.33zM7.56 16.15C8.11 18.28 8.94 19.42 9.21 19.78A.4 .4 0 0 1 8.75 20.39A9 9 0 0 1 4.18 16.45A.4 .4 0 0 1 4.52 15.85H7.17A.4 .4 0 0 1 7.56 16.15zM16.44 16.15C15.89 18.28 15.06 19.42 14.79 19.78A.4 .4 0 0 0 15.25 20.39A9 9 0 0 0 19.82 16.45A.4 .4 0 0 0 19.48 15.85H16.83A.4 .4 0 0 0 16.44 16.15z",
);
export const LightModeIcon = icon(
  "M7.4 12a4.6 4.6 0 1 0 9.2 0 4.6 4.6 0 1 0-9.2 0M10.7 3.4a1 1 0 0 1 1-1h.6a1 1 0 0 1 1 1v1.4a1 1 0 0 1-1 1h-.6a1 1 0 0 1-1-1zM17.16 5a1 1 0 0 1 1.42 0l.42.42a1 1 0 0 1 0 1.42l-.99.99a1 1 0 0 1-1.41 0l-.43-.43a1 1 0 0 1 0-1.41zM20.6 10.7a1 1 0 0 1 1 1v.6a1 1 0 0 1-1 1h-1.4a1 1 0 0 1-1-1v-.6a1 1 0 0 1 1-1zM19 17.16a1 1 0 0 1 0 1.42l-.42.42a1 1 0 0 1-1.42 0l-.99-.99a1 1 0 0 1 0-1.41l.43-.43a1 1 0 0 1 1.41 0zM13.3 20.6a1 1 0 0 1-1 1h-.6a1 1 0 0 1-1-1v-1.4a1 1 0 0 1 1-1h.6a1 1 0 0 1 1 1zM6.84 19a1 1 0 0 1-1.42 0L5 18.58a1 1 0 0 1 0-1.42l.99-.99a1 1 0 0 1 1.41 0l.43.43a1 1 0 0 1 0 1.41zM3.4 13.3a1 1 0 0 1-1-1v-.6a1 1 0 0 1 1-1h1.4a1 1 0 0 1 1 1v.6a1 1 0 0 1-1 1zM5 6.84a1 1 0 0 1 0-1.42L5.42 5a1 1 0 0 1 1.42 0l.99.99a1 1 0 0 1 0 1.41l-.43.43a1 1 0 0 1-1.41 0z",
);
export const LinkIcon = icon(
  lines(
    "M10 7.5H8a4.5 4.5 0 0 0 0 9h2M14 7.5h2a4.5 4.5 0 0 1 0 9h-2M9.2 12h5.6",
  ),
);
export const LinkOffIcon = icon(
  lines(
    "M3.86 10.23A4.5 4.5 0 0 0 8 16.5h2M20.14 13.77A4.5 4.5 0 0 0 16 7.5h-2M4.5 4.5l15 15",
  ),
);
export const OpenInNewIcon = icon(
  lines(
    "M9.4 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.9M14 4.5h5.5V10M19 5l-7.4 7.4",
  ),
);
export const PopupIcon = icon(
  "M5 4h14a2 2 0 0 1 2 2v2a.5.5 0 0 1-.5.5h-17A.5.5 0 0 1 3 8V6a2 2 0 0 1 2-2zM3.5 10.5h17a.5.5 0 0 1 .5.5v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a.5.5 0 0 1 .5-.5z",
);
/** A solid lens with light on its glass: the Online tab before a search */
export const SearchFilledIcon = icon(
  magnifier(
    "M5.15 9.53A5.15 5.15 0 0 1 9.53 5.15A1 1 0 0 1 9.81 7.13A3.15 3.15 0 0 0 7.13 9.81A1 1 0 0 1 5.15 9.53z",
  ),
);
export const SearchIcon = icon(
  magnifier("M10.25 6a4.25 4.25 0 1 1 0 8.5 4.25 4.25 0 1 1 0-8.5z"),
);
export const SearchOffIcon = icon(
  magnifier(
    "M10.25 8.69L11.52 7.42A1.1 1.1 0 0 1 13.08 8.98L11.81 10.25L13.08 11.52A1.1 1.1 0 0 1 11.52 13.08L10.25 11.81L8.98 13.08A1.1 1.1 0 0 1 7.42 11.52L8.69 10.25L7.42 8.98A1.1 1.1 0 0 1 8.98 7.42z",
  ),
);
export const SettingsIcon = icon(
  "m18.98 12-.03-.63 1.73-1.31c.37-.28.47-.8.24-1.21l-1.74-3a.9.9 0 0 0-1.16-.4l-2 .85q-.51-.37-1.09-.63l-.27-2.15a.93.93 0 0 0-.92-.82h-3.47a.94.94 0 0 0-.93.82l-.27 2.15q-.57.26-1.09.63l-2-.85a.9.9 0 0 0-1.16.4l-1.74 3a.95.95 0 0 0 .24 1.22l1.73 1.3a7 7 0 0 0 0 1.26l-1.73 1.31a.94.94 0 0 0-.24 1.21l1.74 3c.23.42.74.58 1.16.4l2-.85q.51.37 1.1.63l.26 2.15c.06.47.46.82.92.82h3.47c.46 0 .86-.35.92-.82l.27-2.15q.57-.26 1.09-.63l2 .85c.43.18.93.02 1.16-.4l1.74-3a.94.94 0 0 0-.24-1.2l-1.73-1.32q.04-.32.04-.63m-6.94 3.26a3.26 3.26 0 1 1 0-6.52 3.26 3.26 0 0 1 0 6.52",
);
export const SidebarIcon = icon(
  "M5 4h7.5a0.5 0.5 0 0 1 0.5 0.5v15a0.5 0.5 0 0 1-0.5 0.5h-7.5a2 2 0 0 1-2-2v-12a2 2 0 0 1 2-2zM15.5 4h3.5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3.5a0.5 0.5 0 0 1-0.5-0.5v-15a0.5 0.5 0 0 1 0.5-0.5z",
);
export const SyncIcon = icon(
  <>
    {/* The same from both sides of the middle, which it turns around (.icon-spin) */}
    {[0, 180].map((angle) => (
      <path
        key={angle}
        transform={`rotate(${angle} 12 12)`}
        d="M3.48 10.3A8.7 8.7 0 0 1 17.56 5.35A1.49 1.49 0 0 1 15.64 7.65A5.7 5.7 0 0 0 6.42 10.9A1.49 1.49 0 0 1 3.48 10.3zM20 4.4v4.8c0 .55-.45 1-1 1h-4.8c-.9 0-1.35-1.1-.7-1.7l4.8-4.8c.6-.65 1.7-.2 1.7.7"
      />
    ))}
  </>,
);
export const WarningIcon = icon(
  cutOut(
    "M4.47 20.5h15.06c1.54 0 2.5-1.67 1.73-3L13.73 4.49c-.77-1.33-2.69-1.33-3.46 0L2.74 17.5c-.77 1.33.19 3 1.73 3M10.9 9.1a1.1 1.1 0 0 1 2.2 0v4a1.1 1.1 0 0 1-2.2 0zM12 15.55a1.35 1.35 0 1 1 0 2.7 1.35 1.35 0 1 1 0-2.7z",
  ),
);
