import { defineConfig } from "vitest/config";
import { WxtVitest } from "wxt/testing/vitest-plugin";

export default defineConfig({
  // `browser` in the tests is WXT's in-memory one
  plugins: [WxtVitest()],
  test: {
    environment: "happy-dom",
    setupFiles: "src/test/setup.ts",
    mockReset: true,
    unstubGlobals: true,
  },
});
