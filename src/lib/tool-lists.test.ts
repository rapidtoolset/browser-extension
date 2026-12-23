import { describe, expect, it } from "vitest";
import {
  MAX_RECENT_TOOLS,
  restoreBookmark,
  withBookmark,
  withRecentTool,
} from "./tool-lists";
import type { Tool } from "./types";

const tool = (alias: string): Tool => ({
  alias,
  name: alias,
  description: "",
  url: `https://rapidtoolset.com/en/tool/${alias}`,
});
const [a, b, c] = [tool("a"), tool("b"), tool("c")] as const;

describe("withBookmark", () => {
  it("adds a tool last, once, and removes it", () => {
    expect(withBookmark([a], b, true)).toEqual([a, b]);
    expect(withBookmark([a, b], a, true)).toEqual([a, b]);
    expect(withBookmark([a, b], a, false)).toEqual([b]);
  });
});

describe("restoreBookmark", () => {
  it("puts a removed bookmark back in its place", () => {
    expect(restoreBookmark([a, c], "b", [a, b, c])).toEqual([a, b, c]);
  });

  it("takes an added one out again", () => {
    expect(restoreBookmark([a, b], "b", [a])).toEqual([a]);
  });
});

describe("withRecentTool", () => {
  it("puts the tool first, once, and keeps only so many", () => {
    expect(withRecentTool([a, b], b)).toEqual([b, a]);
    const many = Array.from({ length: MAX_RECENT_TOOLS }, (_, i) =>
      tool(`tool-${i}`),
    );
    const updated = withRecentTool(many, a);
    expect(updated).toHaveLength(MAX_RECENT_TOOLS);
    expect(updated[0]).toBe(a);
  });
});
