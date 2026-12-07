import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_OPEN_TOOLS_IN,
  loadOpenToolsIn,
  saveOpenToolsIn,
} from "./storage";
import type { OpenToolsIn, Surface } from "./types";

/** The surface's "open tools" setting: where a click on a tool there opens it. */
export function useOpenToolsIn(surface: Surface) {
  const [openToolsIn, _setOpenToolsIn] = useState<OpenToolsIn>(
    DEFAULT_OPEN_TOOLS_IN[surface],
  );

  useEffect(() => {
    loadOpenToolsIn(surface).then(_setOpenToolsIn);
  }, [surface]);

  const setOpenToolsIn = useCallback(
    (value: OpenToolsIn) => {
      _setOpenToolsIn(value);
      saveOpenToolsIn(surface, value);
    },
    [surface],
  );

  return [openToolsIn, setOpenToolsIn] as const;
}
