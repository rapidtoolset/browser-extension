import { useEffect } from "react";
import ExtensionHeader from "@/components/ExtensionHeader";
import PopupContainer from "@/components/PopupContainer";
import SidebarContainer from "@/components/SidebarContainer";
import OpenSidebarButton from "./OpenSidebarButton";
import OpenToolsSetting from "./OpenToolsSetting";
import RapidToolSetView from "./RapidToolSetView";
import { canOpenSidebar, getWindowId } from "../lib/sidebar";
import type { Surface } from "../lib/types";
import { useOpenToolsIn } from "../lib/useOpenToolsIn";
import { useRapidToolSet } from "../lib/useRapidToolSet";

// Browsers let popups grow to 800×600: the full height, and a width past Bootstrap's 576 px "sm"
// breakpoint, so tools opened in the popup get their wider small-screen layouts
const POPUP_WIDTH = 600;
const POPUP_HEIGHT = 600;

interface Props {
  /** Which of the extension's pages this is: the popup or the sidebar */
  surface: Surface;
}

/**
 * The extension's page: the popup, at a fixed size, or the sidebar, as large
 * as the browser makes it. The popup's header can open the sidebar, taking
 * along the tool open in the popup.
 */
export default function App({ surface }: Props) {
  const [openToolsIn, setOpenToolsIn] = useOpenToolsIn(surface);
  // Here rather than in the view, as the header's sidebar button needs the open tool
  const rapidToolSet = useRapidToolSet(surface);

  // The page's window, looked up early so the popup can open the sidebar in it
  // right after a click (getWindowId() keeps the answer)
  useEffect(() => {
    void getWindowId();
  }, []);

  const content = (
    <>
      <ExtensionHeader
        actions={
          surface === "popup" &&
          canOpenSidebar() && <OpenSidebarButton tool={rapidToolSet.openTool} />
        }
        settings={(close) => (
          <OpenToolsSetting
            surface={surface}
            value={openToolsIn}
            onChange={(value) => {
              setOpenToolsIn(value);
              close();
            }}
          />
        )}
      />
      <RapidToolSetView
        surface={surface}
        openToolsIn={openToolsIn}
        rapidToolSet={rapidToolSet}
      />
    </>
  );

  return surface === "popup" ? (
    <PopupContainer
      width={POPUP_WIDTH}
      height={POPUP_HEIGHT}
      fixedHeight
      className="d-flex flex-column"
    >
      {content}
    </PopupContainer>
  ) : (
    <SidebarContainer className="d-flex flex-column">
      {content}
    </SidebarContainer>
  );
}
