import path from "node:path";
import react from "@vitejs/plugin-react";
import type { Plugin } from "postcss";
import { defineConfig } from "wxt";
import bootstrapPostcss from "./src/styles/bootstrap/postcss.config.mjs";

// The IDs the stores know the extension by. Keep them: a new ID is a new
// extension, without its users' data, and the website's sign-in only accepts
// these
const CHROME_KEY =
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxMSAHMc7yOsHQXRknwr5ZVwF9KPBLJ5rSAR2+AQjjQAP+kISx+ydAtM05dfHWNh+bQNKYrfToAFYcwAlGi3gD/9hehSj7kKLjb5EV0LzV4dvkFPslbfear6O3fVSVo/wZrsxm3p8qv5TVWvbTWxGFSAe/r/02xnuPc5UhTKFixkQjBdXVxSNb9pjYnYzn04MxWQi2mToQKihL23sLnQZkgyXflbeIiy9B4x1q5VzgxUL0hImwAddIa09sZlZ4IN/+K5TVSh2geoijIn1548haYj7SWe9qhNH+mlj5LVqhLUN4tVGcsGuh7gWZZId1i9aDgDF3EmzEXyEwrB6zxlx2wIDAQAB";
const FIREFOX_ID = "{0e5c6f70-25d7-460c-8d36-5575129a8d8b}";

const ICONS = {
  16: "icon16.png",
  32: "icon32.png",
  48: "icon48.png",
  128: "icon128.png",
};

const BOOTSTRAP_STYLES = path.resolve(
  import.meta.dirname,
  "src/styles/bootstrap",
);

/**
 * Runs a PostCSS plugin on the stylesheets in `folder` only, as the website's
 * build runs src/styles/bootstrap/postcss.config.mjs on Bootstrap's alone
 */
function inFolder(folder: string, plugin: Plugin): Plugin {
  return {
    postcssPlugin: `${plugin.postcssPlugin}-in-folder`,
    async Once(css, helpers) {
      if (!css.source?.input.file?.startsWith(folder + path.sep)) return;
      await plugin.Once?.(css, helpers);
      // CSS the plugin adds from a comment (Bootstrap's `rtl:raw:`) has no file of its own, which
      // Vite asks every declaration for; it comes from this stylesheet
      css.walkDecls((declaration) => {
        if (!declaration.source?.input.file) declaration.source = css.source;
      });
    },
  };
}

/**
 * `npm run dev` opens the browser in the language in WXT_RAPIDTOOLSET_LOCALE,
 * e.g. "fr" (Norwegian is "nb" in browsers, "no" on the website)
 */
function devBrowserLanguage() {
  const locale = process.env.WXT_RAPIDTOOLSET_LOCALE?.toLowerCase();
  if (!locale) return {};
  const language = locale === "no" ? "nb" : locale;
  return {
    chromiumArgs: [`--lang=${language}`],
    firefoxPref: { "intl.locale.requested": language },
  };
}

export default defineConfig({
  srcDir: "src",
  imports: false,
  webExt: devBrowserLanguage(),
  // The version is package.json's
  manifest: ({ browser }) => ({
    name: "__MSG_extName__",
    description: "__MSG_extDescription__",
    default_locale: "en",
    icons: ICONS,
    action: { default_icon: ICONS },
    // The context menu (src/lib/context-menu.ts) reads the selected text, with its line breaks, or
    // the image in the page it's used on, which the click gives access to (activeTab), and hands
    // it to the tool's page (scripting)
    permissions: [
      "storage",
      "identity",
      "contextMenus",
      "activeTab",
      "scripting",
    ],
    host_permissions: ["https://rapidtoolset.com/*"],
    // The first versions with all the extension uses. Browsers before them keep the version they
    // have instead of updating to one that breaks
    ...(browser === "chrome" && {
      key: CHROME_KEY,
      minimum_chrome_version: "116",
    }),
    ...(browser === "firefox" && {
      browser_specific_settings: {
        gecko: {
          id: FIREFOX_ID,
          strict_min_version: "128.0",
          // Nothing is sent until the user links an account, which then asks for this one
          // (requestAccountDataConsent()). A new required one would hold back updates until
          // each user accepts it
          data_collection_permissions: {
            required: ["none"],
            optional: ["authenticationInfo"],
          },
        },
      },
    }),
  }),
  vite: () => ({
    plugins: [react()],
    css: {
      // Bootstrap compiled from Sass in the website's colors (src/styles/bootstrap), with the
      // website's options: comments kept for the right-to-left step, and no warnings about
      // Bootstrap's own deprecations or the `@import`s its Sass still needs
      preprocessorOptions: {
        scss: {
          style: "expanded",
          quietDeps: true,
          silenceDeprecations: ["import"],
        },
      },
      postcss: {
        plugins: bootstrapPostcss.plugins.map((plugin) =>
          inFolder(BOOTSTRAP_STYLES, plugin),
        ),
      },
    },
  }),
});
