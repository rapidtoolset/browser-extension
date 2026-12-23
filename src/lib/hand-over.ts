import { type Browser, browser } from "wxt/browser";

/*
 * Handing a tool's page on the website what was right-clicked, for the context
 * menu (src/lib/context-menu.ts). A script run in the page puts it where the
 * website takes it, and tells the page it's there. It goes from tab to tab: it
 * reaches no server, and not the browser's history either, as it would in the
 * page's address.
 */

/** Text, as the website's src/utils/extension-text.ts takes it */
export interface TextHandOver {
  input: string;
  /** Other values the tool reads, such as the case converter's `to` */
  options: Record<string, string>;
}

/** An image, as the website's src/utils/extension-file.ts takes it */
export interface ImageHandOver {
  /** The image's file, as a base64 data: URL */
  dataUrl: string;
  name: string;
  /** Whether it's cut out of a screenshot, which the tool tells the user */
  screenshot: boolean;
  /** Other values the tool reads, such as `lang`, the language of the image's page */
  options: Record<string, string>;
}

/** The window property the website takes it from, and the event it listens to */
const PLACES = {
  text: { property: "__extensionText", event: "rapidtoolset:text" },
  image: { property: "__extensionFile", event: "rapidtoolset:file" },
} as const;

/** How long to wait for a tool's page to load */
const LOAD_TIMEOUT_MS = 60_000;

/** Hands text to the tool's page at `url`, which the tab is opening. */
export function handOverText(
  tabId: number,
  url: string,
  text: TextHandOver,
): Promise<void> {
  return handOver(tabId, url, "text", text);
}

/** Hands an image to the tool's page at `url`, which the tab is opening or has open. */
export function handOverImage(
  tabId: number,
  url: string,
  image: ImageHandOver,
): Promise<void> {
  return handOver(tabId, url, "image", image);
}

/**
 * Resolves once the page has it, as soon as the tab shows the page, so the tool
 * finds it when it starts. Rejects if the tab is closed or takes too long.
 */
function handOver(
  tabId: number,
  url: string,
  kind: keyof typeof PLACES,
  value: TextHandOver | ImageHandOver,
): Promise<void> {
  const { property, event } = PLACES[kind];
  return new Promise((resolve, reject) => {
    let handedOver = false;
    // One try after another, so the page never gets it twice
    let tries = Promise.resolve();
    const tryNow = () => {
      tries = tries.then(async () => {
        if (handedOver) return;
        try {
          const [injection] = await browser.scripting.executeScript({
            target: { tabId },
            world: "MAIN",
            injectImmediately: true,
            func: putInPage,
            args: [url, property, event, value],
          });
          handedOver = injection?.result === true;
        } catch {
          // The tab doesn't show the page yet
        }
        if (handedOver) finish();
      });
    };

    const onUpdated = (id: number, change: Browser.tabs.OnUpdatedInfo) => {
      // The tab shows another page, or has loaded it
      if (id === tabId && (change.url || change.status)) tryNow();
    };
    const onRemoved = (id: number) => {
      if (id === tabId) finish(new Error("The tab was closed"));
    };
    const timer = setTimeout(
      () => finish(new Error("The page took too long to load")),
      LOAD_TIMEOUT_MS,
    );
    function finish(error?: Error) {
      clearTimeout(timer);
      browser.tabs.onUpdated.removeListener(onUpdated);
      browser.tabs.onRemoved.removeListener(onRemoved);
      if (error) reject(error);
      else resolve();
    }

    browser.tabs.onUpdated.addListener(onUpdated);
    browser.tabs.onRemoved.addListener(onRemoved);
    // It may show the page already
    tryNow();
  });
}

/**
 * Runs in the tab, in the page's own scripts' world: puts the value where the
 * website takes it and tells it, if the page is the tool's. Returns whether it is.
 */
function putInPage(
  url: string,
  property: string,
  event: string,
  value: unknown,
): boolean {
  if (location.origin + location.pathname !== url) return false;
  Object.assign(window, { [property]: value });
  window.dispatchEvent(new Event(event));
  return true;
}
