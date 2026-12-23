import { type Browser, browser } from "wxt/browser";

/*
 * The image right-clicked in a page, for the context menu's image tools
 * (src/lib/context-menu.ts), which hand it to a tool (src/lib/hand-over.ts).
 */

export interface PageImage {
  /** The image's file, as a base64 data: URL */
  dataUrl: string;
  /** A name for the file, from the image's address */
  name: string;
  /** Whether it's cut out of a screenshot, as the page may not read the file */
  screenshot: boolean;
  /** The language of the page it's on, if the page says */
  lang?: string;
}

/** Where something is on screen, in CSS pixels from the viewport's top left corner */
interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What findImage, run in the page, found */
interface FoundImage {
  /** The image's file, where the page may read it */
  dataUrl?: string;
  /** Else the part of the image on screen, to cut out of a screenshot of the tab */
  area?: Area;
  /** The viewport's width in CSS pixels, for the screenshot's scale */
  viewportWidth?: number;
  lang?: string;
}

/** Larger files are cut out of a screenshot too: they'd be a third larger again as data: URLs */
const MAX_FILE_SIZE = 16 * 1024 * 1024;

/** How long to wait for an image's file, from the browser's cache or the network */
const READ_TIMEOUT_MS = 5000;

/**
 * Reads the image right-clicked in the tab, which the click lets the extension
 * do (activeTab): its file where the page may read it, which is its own images
 * and other sites' that allow it, and it's one of `fileTypes`, or else the
 * part of it on screen, cut out of a screenshot of the tab.
 *
 * The tab has to show the image until `captured`. `image`, which may take
 * READ_TIMEOUT_MS, is undefined where the image can't be read, as in the
 * browser's own pages or another site's frame. Neither rejects.
 */
export function readPageImage(
  info: Browser.contextMenus.OnClickData,
  tab: Browser.tabs.Tab | undefined,
  fileTypes: readonly string[],
): { captured: Promise<unknown>; image: Promise<PageImage | undefined> } {
  const src = info.srcUrl;
  if (!src || tab?.id === undefined || tab.id < 0) {
    return { captured: Promise.resolve(), image: Promise.resolve(undefined) };
  }

  // Both right away, while the tab still shows what was clicked
  const found = browser.scripting
    .executeScript({
      target: { tabId: tab.id, frameIds: [info.frameId ?? 0] },
      injectImmediately: true,
      func: findImage,
      args: [src, [...fileTypes], MAX_FILE_SIZE, READ_TIMEOUT_MS],
    })
    .then(([injection]) => injection?.result as FoundImage | undefined)
    .catch(() => undefined);
  const screenshot = browser.tabs
    .captureVisibleTab(tab.windowId, { format: "png" })
    .catch(() => undefined);

  return {
    captured: screenshot,
    image: Promise.all([found, screenshot]).then(([found, screenshot]) =>
      found ? toPageImage(src, found, screenshot) : undefined,
    ),
  };
}

async function toPageImage(
  src: string,
  found: FoundImage,
  screenshot: string | undefined,
): Promise<PageImage | undefined> {
  const { dataUrl, area, viewportWidth, lang } = found;
  if (dataUrl) {
    return { dataUrl, name: fileName(src, dataUrl), screenshot: false, lang };
  }
  if (!screenshot || !area || !viewportWidth) return undefined;
  const cut = await cutOut(screenshot, area, viewportWidth).catch(
    () => undefined,
  );
  if (!cut) return undefined;
  return { dataUrl: cut, name: fileName(src, cut), screenshot: true, lang };
}

/**
 * Runs in the page: the image at `src` on screen, its file where the page may
 * read it, else where it is, and the language of the page around it
 */
async function findImage(
  src: string,
  fileTypes: string[],
  maxFileSize: number,
  timeout: number,
): Promise<FoundImage> {
  const isOnScreen = ({ width, height, top, right, bottom, left }: DOMRect) =>
    width > 0 &&
    height > 0 &&
    bottom > 0 &&
    right > 0 &&
    top < innerHeight &&
    left < innerWidth;
  const image = Array.from(document.images).find(
    (element) =>
      (element.currentSrc === src || element.src === src) &&
      isOnScreen(element.getBoundingClientRect()),
  );
  const lang =
    (image?.closest("[lang]") ?? document.documentElement)
      .getAttribute("lang")
      ?.trim() || undefined;
  // Measured first, as the page may scroll while the file is read. A screenshot shows the tab's
  // viewport, which a frame's position would have to be added to
  let onScreen: FoundImage = { lang };
  if (image && window === window.top) {
    const rect = image.getBoundingClientRect();
    const x = Math.max(rect.left, 0);
    const y = Math.max(rect.top, 0);
    onScreen = {
      area: {
        x,
        y,
        width: Math.min(rect.right, innerWidth) - x,
        height: Math.min(rect.bottom, innerHeight) - y,
      },
      viewportWidth: innerWidth,
      lang,
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    const response = await fetch(src, { signal: controller.signal });
    const file = await response.blob();
    clearTimeout(timer);
    // Without parameters a server may add, as in "image/svg+xml; charset=utf-8"
    const type = file.type.split(";", 1)[0]!.trim();
    if (response.ok && fileTypes.includes(type) && file.size <= maxFileSize) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file.slice(0, file.size, type));
      });
      return { dataUrl, lang };
    }
  } catch {
    // Another site's image that doesn't allow it, or one that took too long
  }

  return onScreen;
}

/** The part of the screenshot, a PNG data: URL of the viewport, in `area` */
async function cutOut(
  screenshot: string,
  area: Area,
  viewportWidth: number,
): Promise<string | undefined> {
  const bitmap = await createImageBitmap(dataUrlToBlob(screenshot));
  try {
    const scale = bitmap.width / viewportWidth;
    const x = Math.round(area.x * scale);
    const y = Math.round(area.y * scale);
    const width = Math.min(Math.round(area.width * scale), bitmap.width - x);
    const height = Math.min(Math.round(area.height * scale), bitmap.height - y);
    if (width < 1 || height < 1) return undefined;

    const canvas = new OffscreenCanvas(width, height);
    canvas
      .getContext("2d")
      ?.drawImage(bitmap, x, y, width, height, 0, 0, width, height);
    return blobToDataUrl(await canvas.convertToBlob({ type: "image/png" }));
  } finally {
    bitmap.close();
  }
}

function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(",");
  const type = dataUrl.slice("data:".length, dataUrl.indexOf(";"));
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type });
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  // In chunks: String.fromCharCode takes only so many arguments
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return `data:${blob.type};base64,${btoa(binary)}`;
}

/** File extensions that aren't the second part of the type */
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/svg+xml": "svg",
};

/** A file name from the image's address, like "photo.jpg" for …/photo.jpg?w=600, with the extension of its type */
export function fileName(src: string, dataUrl: string): string {
  const type = dataUrl.slice("data:".length, dataUrl.indexOf(";"));
  const extension = EXTENSIONS[type] ?? type.split("/")[1];
  let name = "";
  try {
    const { protocol, pathname } = new URL(src);
    if (protocol === "http:" || protocol === "https:") {
      name = decodeURIComponent(pathname.split("/").pop() ?? "")
        .replace(/\.[^.]*$/, "")
        .replace(/[\\/:*?"<>|]/g, "-")
        .slice(0, 100);
    }
  } catch {
    // An address decodeURIComponent can't read
  }
  return `${name || "image"}.${extension}`;
}
