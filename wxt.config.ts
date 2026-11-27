import path from "node:path";
import react from "@vitejs/plugin-react";
import type { Plugin } from "postcss";
import { defineConfig } from "wxt";
import manifest from "./extensions/rapidtoolset/manifest.config";
import { isSupportedLocale } from "./extensions/rapidtoolset/lib/locales";
import bootstrapPostcss from "./src/styles/bootstrap/postcss.config.mjs";

const root = import.meta.dirname;

const BOOTSTRAP_STYLES = path.resolve(root, "src", "styles", "bootstrap");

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

function getBrowserLocaleConfig() {
  const locale = process.env.WXT_RAPIDTOOLSET_LOCALE?.toLowerCase();
  if (!locale || !isSupportedLocale(locale)) return {};

  // Browsers call Norwegian Bokmål "nb", the website calls it "no"
  const browserLocale = locale === "no" ? "nb" : locale;
  return {
    chromiumArgs: [`--lang=${browserLocale}`],
    firefoxPref: {
      "intl.locale.requested": browserLocale,
    },
  };
}

export default defineConfig({
  srcDir: "src",
  entrypointsDir: path.resolve(
    root,
    "extensions",
    "rapidtoolset",
    "entrypoints",
  ),
  publicDir: "extensions/rapidtoolset/public",
  outDir: ".output",
  imports: false,
  webExt: getBrowserLocaleConfig(),
  manifest: (env) => {
    if (env.browser === "firefox") {
      return {
        ...manifest,
        browser_specific_settings: {
          gecko: {
            id: "{0e5c6f70-25d7-460c-8d36-5575129a8d8b}",
            data_collection_permissions: {
              required: ["none"],
            },
          },
        },
      };
    }
    if (env.browser === "chrome") {
      return {
        ...manifest,
        key: "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxMSAHMc7yOsHQXRknwr5ZVwF9KPBLJ5rSAR2+AQjjQAP+kISx+ydAtM05dfHWNh+bQNKYrfToAFYcwAlGi3gD/9hehSj7kKLjb5EV0LzV4dvkFPslbfear6O3fVSVo/wZrsxm3p8qv5TVWvbTWxGFSAe/r/02xnuPc5UhTKFixkQjBdXVxSNb9pjYnYzn04MxWQi2mToQKihL23sLnQZkgyXflbeIiy9B4x1q5VzgxUL0hImwAddIa09sZlZ4IN/+K5TVSh2geoijIn1548haYj7SWe9qhNH+mlj5LVqhLUN4tVGcsGuh7gWZZId1i9aDgDF3EmzEXyEwrB6zxlx2wIDAQAB",
      };
    }
    return manifest;
  },
  zip: {
    name: "rapidtoolset",
    artifactTemplate: "rapidtoolset-{{version}}-{{browser}}.zip",
  },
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
