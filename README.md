# RapidToolSet

Browser extension for [rapidtoolset.com](https://rapidtoolset.com/): search, bookmark and open its tools from the toolbar, the sidebar or the right-click menu.

**Install:** [Chrome](https://chromewebstore.google.com/detail/njmnbhbdgnbkjknnmfhinhbbpjpcclld) · [Firefox](https://addons.mozilla.org/en-US/firefox/addon/rapidtoolset/)

<p>
  <img src="store/screenshot-1-search.png" width="49%" vspace="2" alt="Searching for tools and reopening the recently used ones in the popup" />
  <img src="store/screenshot-2-bookmarks.png" width="49%" vspace="2" alt="Bookmarked tools in the popup, synced with a RapidToolSet account" />
  <img src="store/screenshot-3-open-tools.png" width="49%" vspace="2" alt="The settings menu and a tool open in the popup, in the dark and the light theme" />
  <img src="store/screenshot-4-sidebar.png" width="49%" vspace="2" alt="A tool open in the sidebar, next to a web page" />
  <img src="store/screenshot-5-context-menu.png" width="49%" vspace="2" alt="The right click menus on text, a link, a page and an image" />
</p>

## Develop

Node.js 22+.

```bash
npm install
npm run dev     # Chrome with hot reload
npm run build   # into .output/
npm test        # also: npm run typecheck, npm run format
```

Add `:firefox` to `dev`, `build` or `zip` for Firefox. For another language: `WXT_RAPIDTOOLSET_LOCALE=fr npm run dev`

## Release

Raise the version in `package.json` and push to `master`: the workflow creates a GitHub release with both zips. If the extension needs something new from the website, deploy the website first.

So that updates reach users and keep their data:

- Never change the `tool_hub_*` and `app-theme` storage keys, what's stored under them, or the extension IDs in `wxt.config.ts`
- Avoid new required permissions: they can hold an update back until the user accepts them
- Keep the website's `/api/public` working for every released version

## License

[GPL-3.0](LICENSE)
