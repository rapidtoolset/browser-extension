import { describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { FakeWebsite } from "@/test/website";
import { AuthRevokedError, fetchUser, searchTools } from "./api";

const { local } = fakeBrowser.storage;

describe("a token the website refuses", () => {
  it("is forgotten", async () => {
    new FakeWebsite().token = null;
    await local.set({ tool_hub_auth_token: "old" });
    await expect(fetchUser("old")).rejects.toThrow(AuthRevokedError);
    expect(await local.get()).toEqual({});
  });

  it("doesn't take along an account linked since", async () => {
    new FakeWebsite().token = "new";
    await local.set({ tool_hub_auth_token: "new" });
    await expect(fetchUser("old")).rejects.toThrow(AuthRevokedError);
    expect(await local.get()).toEqual({ tool_hub_auth_token: "new" });
  });
});

describe("a website that can't be reached", () => {
  it("is reported as such, also when another page answers", async () => {
    vi.stubGlobal("fetch", async () => new Response("<html>Sign in</html>"));
    await expect(searchTools("qr")).rejects.toThrow("errorUnreachable");
  });
});
