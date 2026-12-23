# RapidToolSet

Browser extension for [rapidtoolset.com](https://rapidtoolset.com/): search its tools, bookmark them (synced with a RapidToolSet account if linked) and open them in a new tab, the popup or the sidebar. Its right-click menu opens a tool with the selected text, a link, the page's address or an image filled in.

[Chrome](https://chromewebstore.google.com/detail/njmnbhbdgnbkjknnmfhinhbbpjpcclld) · [Firefox](https://addons.mozilla.org/en-US/firefox/addon/rapidtoolset/)

## Develop

Node.js 22+.

```bash
npm install
npm run dev          # Chrome with hot reload; dev:firefox for Firefox
npm run build        # .output/chrome-mv3; build:firefox for .output/firefox-mv2
npm run zip          # store zip in .output/; zip:firefox for Firefox
npm run typecheck
npm test             # in src/**/*.test.ts, with an in-memory browser and website
npm run format       # format:check only checks
```

To run the dev browser in another language: `WXT_RAPIDTOOLSET_LOCALE=fr npm run dev`

## Layout

- `src/entrypoints/`: the popup, the sidebar (Chrome's side panel) and the background script. The popup and the sidebar both render `src/components/App.tsx`
- `src/components/`, `src/hooks/`: UI and state
- `src/lib/`: storage, the website's API, account linking, languages, and the right-click menu (`context-menu.ts`). The menu's tools get their text or image from a script run in the tool's page (`hand-over.ts`), which keeps it out of the address and the browser's history. The website takes it in its `src/utils/extension-text.ts` and `extension-file.ts`
- `src/styles/bootstrap/`: the website's Bootstrap setup, trimmed to what the extension uses. `src/styles/extension/`: the extension's own styles
- `public/`: icons and `_locales/` (the website's 16 languages; English is the source)
- `store/`: store screenshots and promo tiles. These are not shipped in the extension
- `wxt.config.ts`: the manifest and build settings

## Release

Raise the version in `package.json` and push to `master`. The workflow checks every push and pull request, and creates a GitHub release with both zips when the version has none yet. Deploy the website first when the extension needs something new from it.

## Keep updates safe

Users keep their bookmarks, settings and linked account across updates only if these stay unchanged:

- the `tool_hub_*` keys in `browser.storage.local`, which date from the Tool Hub name, and what is stored under them (`src/lib/storage.ts`)
- the `app-theme` key in `localStorage`
- the Chrome `key` and the Firefox `id` in `wxt.config.ts`, which fix the extension IDs that the website's sign-in accepts

Bookmarks saved before 2.0 have no `alias`. It's read from their URL instead.

A new required permission, in `permissions`, `host_permissions` or Firefox's `data_collection_permissions`, can hold an update back until each user accepts it. Browsers older than the minimum versions in `wxt.config.ts` keep the version they have. On the website, `/api/public` has to keep working for every released version.

## License

GPL-3.0, see [LICENSE](LICENSE).
