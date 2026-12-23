import type { MouseEvent } from "react";
import type { Tool } from "@/lib/types";

/** What a click on a tool does, the same in every list of tools */
export interface ToolActions {
  /**
   * Opens the tool inside the extension (the popup or the sidebar). Without it,
   * the tool's link opens the website in a new tab
   */
  onOpen?: (tool: Tool) => void;
  /** Called when the tool is opened, wherever that is */
  onUse: (tool: Tool) => void;
}

interface Props extends ToolActions {
  tool: Tool;
}

function hasModifierKey(event: MouseEvent): boolean {
  return event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
}

/**
 * A tool's name, opening it. With onOpen, a click opens the tool in the
 * extension. The link stays a real one, so a middle click or a click with a
 * modifier key still does what it does on links (a new tab or window).
 */
export default function ToolLink({ tool, onOpen, onUse }: Props) {
  return (
    <a
      href={tool.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => {
        onUse(tool);
        if (!onOpen || hasModifierKey(event)) return;
        event.preventDefault();
        onOpen(tool);
      }}
      onAuxClick={(event) => {
        // The middle button; the right one opens the link's menu
        if (event.button === 1) onUse(tool);
      }}
      className="link-reset text-dark-emphasis text-uppercase fw-extrabold"
      style={{ overflowWrap: "anywhere" }}
    >
      {tool.name}
    </a>
  );
}
