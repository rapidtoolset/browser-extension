import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { useRecentTools } from "./useRecentTools";

const { local } = fakeBrowser.storage;

const JSON_FORMATTER = {
  alias: "json-formatter",
  name: "JSON formatter",
  description: "",
  url: "https://rapidtoolset.com/en/tool/json-formatter",
};

async function open({ incognito = false } = {}) {
  vi.spyOn(fakeBrowser.windows, "getCurrent").mockResolvedValue({
    incognito,
  } as unknown as void);
  const { result } = renderHook(() => useRecentTools());
  await waitFor(() => expect(result.current.restored).toBe(true));
  return result;
}

describe("useRecentTools", () => {
  it("shows a tool used in another page of the extension, and clears them in both", async () => {
    const [popup, sidebar] = [await open(), await open()];
    act(() => popup.current.markUsed(JSON_FORMATTER));
    await waitFor(() =>
      expect(sidebar.current.tools).toEqual([JSON_FORMATTER]),
    );
    act(() => sidebar.current.clear());
    await waitFor(() => expect(popup.current.tools).toEqual([]));
  });

  it("doesn't keep tools opened in a private window", async () => {
    const page = await open({ incognito: true });
    act(() => page.current.markUsed(JSON_FORMATTER));
    expect(page.current.tools).toEqual([]);
    expect(await local.get()).toEqual({});
  });
});
