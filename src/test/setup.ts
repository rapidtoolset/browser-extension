import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";

beforeEach(() => {
  fakeBrowser.reset();
  // Parts of the extension API the in-memory browser leaves out
  setLanguage("en-US");
  vi.spyOn(fakeBrowser.i18n, "getMessage").mockImplementation(
    (key: string, substitutions?: unknown) =>
      substitutions === undefined ? key : `${key}: ${String(substitutions)}`,
  );
});

afterEach(cleanup);

/** Sets the browser's language, e.g. "de-DE". */
export function setLanguage(language: string): void {
  vi.spyOn(fakeBrowser.i18n, "getUILanguage").mockReturnValue(language);
}
