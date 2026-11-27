# RapidToolSet

Discover and launch web tools, with i18n support. Built with [WXT](https://wxt.dev/), React 19, TypeScript, and Bootstrap 5, styled to match the [RapidToolSet](https://rapidtoolset.com/) website.

[Chrome](https://chromewebstore.google.com/detail/njmnbhbdgnbkjknnmfhinhbbpjpcclld) | [Firefox](https://addons.mozilla.org/en-US/firefox/addon/rapidtoolset/)

## Requirements

- Node.js 20+
- npm 10+

## Getting started

```bash
npm install
npm run dev                  # dev mode, launches the browser with hot-reload
npm run build                # production build
npm run zip                  # zip output for store submission (in .output/)
npm run format               # write Prettier formatting changes
npm run format:check         # verify formatting without modifying files
```

## Project layout

- [src/components/](src/components/) — shared widgets (`ExtensionHeader`, `PopupContainer`, `EmptyState`, `Tabs`, …), modeled on the website's components
- [src/styles/bootstrap/](src/styles/bootstrap/) — Bootstrap compiled from Sass in the website's colors: copies of rapid-tool-set's `src/styles/bootstrap`, except `index.scss`, which picks the parts the popup uses. Copy them again when the website's look changes
- [src/styles/extension/](src/styles/extension/) — the popup's own styles, mostly following the website's `src/styles/site`
- [extensions/rapidtoolset/](extensions/rapidtoolset/) — extension-specific code

## Languages

The popup follows the browser's language, in any of the website's 16 languages (English otherwise; Arabic switches it to a right-to-left layout). Its strings are in [extensions/rapidtoolset/public/\_locales/](extensions/rapidtoolset/public/_locales/), with English as the source, and the supported locales are listed in [extensions/rapidtoolset/lib/locales.ts](extensions/rapidtoolset/lib/locales.ts).

To run the dev browser in another language, pass its locale code:

```bash
WXT_RAPIDTOOLSET_LOCALE=fr npm run dev
```

## Icons

Icons and promo tiles are auto-generated into `extensions/rapidtoolset/public/` from `public/logo.png`, which is the website's logo tile (`public/lightning-bolt.svg` in rapid-tool-set) rendered at 1024 px:

```bash
npm run generate-icons
npm run generate-promo-tiles
```

Override icon generation inputs by passing `--source`, `--output`, `--sizes`, `--background`, or `--radius` to [scripts/generate-icons.tsx](scripts/generate-icons.tsx).

## Key libraries

- [WXT](https://wxt.dev/) — extension framework
- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Bootstrap 5](https://getbootstrap.com/), compiled with [Sass](https://sass-lang.com/)
- [Material Icons](https://mui.com/material-ui/material-icons/) (`@mui/icons-material`), the website's only icons

## License

GPL-3.0. See [LICENSE](LICENSE).
