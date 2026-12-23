import { type Browser, browser } from "wxt/browser";
import { handOverImage, handOverText } from "./hand-over";
import { t } from "./i18n";
import { readPageImage } from "./page-image";
import { getToolUrl } from "./website";

/*
 * The extension's submenu in the browser's context menu. Its items open a tool
 * in a new tab with what was right-clicked as its input: the selected text, a
 * link, the page's address or an image (src/lib/page-image.ts). The tool's
 * page is handed it once it's open (src/lib/hand-over.ts).
 */

type MessageKey = Parameters<typeof t>[0];

/** What an item works on, and so where it shows: on selected text, a link, the page or an image */
type Target = "selection" | "link" | "page" | "image";

interface Item {
  id: string;
  target: Target;
  /** Its label */
  title: MessageKey;
  /** The submenu it's in, if not the extension's own */
  parentId?: string;
  /** The tool it opens. A submenu has none */
  tool?: ItemTool;
}

interface ItemTool {
  alias: string;
  /** Other values the tool reads with its input */
  options?: Record<string, string>;
  /** The types of image files it opens, for an image tool. It gets others as a screenshot */
  fileTypes?: readonly string[];
}

/** The extension's submenu, with the extension's name */
const MENU_ID = "rapidtoolset";
const CASE_MENU_ID = "change-case";
const COUNT_MENU_ID = "count";
const ENCODE_MENU_ID = "encode";
const DECODE_MENU_ID = "decode";

/** The image files every image tool opens */
const IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/bmp",
];
/** The ones tools open that leave reading the image to the browser */
const BROWSER_IMAGE_TYPES = [...IMAGE_TYPES, "image/avif"];

/** The image editors, by their tools, with what they do as labels, and the files they open */
const IMAGE_EDITORS: [string, MessageKey, readonly string[]][] = [
  ["image-compressor", "menuImageCompress", BROWSER_IMAGE_TYPES],
  ["image-cropper", "menuImageCrop", BROWSER_IMAGE_TYPES],
  ["image-resizer", "menuImageResize", BROWSER_IMAGE_TYPES],
  ["image-rotator", "menuImageRotate", BROWSER_IMAGE_TYPES],
  ["image-censor", "menuImageCensor", BROWSER_IMAGE_TYPES],
  [
    "image-converter",
    "menuImageConvert",
    [...BROWSER_IMAGE_TYPES, "image/svg+xml"],
  ],
];

/** The case converter's formats (its `to`), with their labels */
const CASES: [string, MessageKey][] = [
  ["upperCase", "menuCaseUpper"],
  ["lowerCase", "menuCaseLower"],
  ["sentenceCase", "menuCaseSentence"],
  ["capitalCase", "menuCaseCapital"],
  ["camelCase", "menuCaseCamel"],
  ["pascalCase", "menuCasePascal"],
  ["snakeCase", "menuCaseSnake"],
  ["kebabCase", "menuCaseKebab"],
  ["constantCase", "menuCaseConstant"],
];

/** The counters, by their tools, with what they count as labels */
const COUNTERS: [string, MessageKey][] = [
  ["word-counter", "menuCountWords"],
  ["character-counter", "menuCountCharacters"],
  ["sentence-counter", "menuCountSentences"],
  ["paragraph-counter", "menuCountParagraphs"],
  ["reading-time-estimator", "menuCountReadingTime"],
  ["text-statistics-counter", "menuCountAll"],
];

/** The encoders, by their tools, with their formats as labels */
const ENCODERS: [string, MessageKey][] = [
  ["base64-encoder", "menuBase64"],
  ["url-encoder", "menuUrl"],
  ["html-entities-encoder", "menuHtmlEntities"],
];

/** The decoders, by their tools, with their formats as labels */
const DECODERS: [string, MessageKey][] = [
  ["base64-decoder", "menuBase64"],
  ["url-decoder", "menuUrl"],
  ["html-entities-decoder", "menuHtmlEntities"],
  ["jwt-parser", "menuJwt"],
];

/** Items of the submenu `parentId` that open these tools with the selected text */
function toolItems(parentId: string, tools: [string, MessageKey][]): Item[] {
  return tools.map(([alias, title]) => ({
    id: alias,
    target: "selection",
    title,
    parentId,
    tool: { alias },
  }));
}

/** The items, in their order. A submenu's items come after it */
const ITEMS: Item[] = [
  {
    id: "qr-selection",
    target: "selection",
    title: "menuQrSelection",
    tool: { alias: "qr-code-generator" },
  },
  {
    id: "qr-link",
    target: "link",
    title: "menuQrLink",
    tool: { alias: "qr-code-generator" },
  },
  {
    id: "qr-page",
    target: "page",
    title: "menuQrPage",
    tool: { alias: "qr-code-generator" },
  },
  {
    id: "clean-link",
    target: "link",
    title: "menuCleanLink",
    tool: { alias: "url-cleaner" },
  },
  {
    id: "clean-page-link",
    target: "page",
    title: "menuCleanPageLink",
    tool: { alias: "url-cleaner" },
  },
  {
    id: "read-qr",
    target: "image",
    title: "menuReadQr",
    tool: { alias: "qr-code-reader", fileTypes: IMAGE_TYPES },
  },
  {
    id: "extract-text",
    target: "image",
    title: "menuExtractText",
    tool: { alias: "ocr-image-text-extractor", fileTypes: IMAGE_TYPES },
  },
  {
    id: "extract-colors",
    target: "image",
    title: "menuExtractColors",
    tool: { alias: "image-color-extractor", fileTypes: BROWSER_IMAGE_TYPES },
  },
  ...IMAGE_EDITORS.map(([alias, title, fileTypes]): Item => ({
    id: alias,
    target: "image",
    title,
    tool: { alias, fileTypes },
  })),
  { id: CASE_MENU_ID, target: "selection", title: "menuChangeCase" },
  ...CASES.map(([to, title]): Item => ({
    id: `case-${to}`,
    target: "selection",
    title,
    parentId: CASE_MENU_ID,
    tool: { alias: "case-converter", options: { to } },
  })),
  { id: COUNT_MENU_ID, target: "selection", title: "menuCount" },
  ...toolItems(COUNT_MENU_ID, COUNTERS),
  { id: ENCODE_MENU_ID, target: "selection", title: "menuEncode" },
  ...toolItems(ENCODE_MENU_ID, ENCODERS),
  { id: DECODE_MENU_ID, target: "selection", title: "menuDecode" },
  ...toolItems(DECODE_MENU_ID, DECODERS),
];

/**
 * Adds the items to the context menu, in the browser's language, replacing the
 * ones from before (Chrome keeps them over restarts, Firefox doesn't), and
 * handles their clicks. Call it as the background script starts.
 */
export function setUpContextMenu(): void {
  browser.contextMenus.onClicked.addListener(handleClick);
  void browser.contextMenus.removeAll().then(createItems);
}

function createItems(): void {
  const create = (properties: Browser.contextMenus.CreateProperties) =>
    browser.contextMenus.create(properties, () => {
      const error = browser.runtime.lastError;
      if (error) console.error("Couldn't add", properties.id, error.message);
    });

  create({
    id: MENU_ID,
    title: t("extName"),
    contexts: ["selection", "link", "page", "image"],
  });
  for (const item of ITEMS) {
    create({
      id: item.id,
      parentId: item.parentId ?? MENU_ID,
      title: t(item.title),
      contexts: [item.target],
    });
  }
}

function handleClick(
  info: Browser.contextMenus.OnClickData,
  tab?: Browser.tabs.Tab,
): void {
  const item = ITEMS.find((item) => item.id === info.menuItemId);
  if (!item?.tool) return;
  openTool(item.target, item.tool, info, tab).catch((error: unknown) =>
    console.error("Couldn't open", item.id, error),
  );
}

/** Opens the tool in a new tab, with what was right-clicked as its input. */
async function openTool(
  target: Target,
  tool: ItemTool,
  info: Browser.contextMenus.OnClickData,
  tab: Browser.tabs.Tab | undefined,
): Promise<void> {
  if (target === "image") {
    await openImageTool(tool, info, tab);
    return;
  }

  const input =
    target === "selection"
      ? await getSelectedText(info, tab)
      : target === "link"
        ? info.linkUrl
        : info.pageUrl;
  if (!input) return;

  const url = getToolUrl(tool.alias);
  const opened = await openTab(url, tab);
  if (opened.id === undefined) return;
  await handOverText(opened.id, url, { input, options: tool.options ?? {} });
}

/**
 * Opens the tool in a new tab and hands it the right-clicked image, with the
 * language of the page it's on, which the text extractor reads it in. Where
 * the image can't be read, the tool stays empty, to drop the image in.
 */
async function openImageTool(
  tool: ItemTool,
  info: Browser.contextMenus.OnClickData,
  tab: Browser.tabs.Tab | undefined,
): Promise<void> {
  const { captured, image } = readPageImage(info, tab, tool.fileTypes ?? []);
  // The new tab covers the image, but needn't wait for its file
  await captured;
  const url = getToolUrl(tool.alias);
  const opened = await openTab(url, tab);
  const read = await image;
  if (!read || opened.id === undefined) return;

  const { dataUrl, name, screenshot, lang } = read;
  await handOverImage(opened.id, url, {
    dataUrl,
    name,
    screenshot,
    options: { ...tool.options, ...(lang && { lang }) },
  });
}

/** Opens `url` in a new tab next to the one the menu was used in. */
function openTab(
  url: string,
  tab: Browser.tabs.Tab | undefined,
): Promise<Browser.tabs.Tab> {
  return browser.tabs.create({
    url,
    ...(tab && { windowId: tab.windowId, index: tab.index + 1 }),
    ...(tab?.id !== undefined && tab.id >= 0 && { openerTabId: tab.id }),
  });
}

/**
 * The selected text with its line breaks, read in the page, which the click
 * lets the extension do (activeTab). Where it can't, as in the browser's own
 * pages or another site's frame, it's the menu's `selectionText`, in which
 * Chrome puts spaces for line breaks.
 */
async function getSelectedText(
  info: Browser.contextMenus.OnClickData,
  tab: Browser.tabs.Tab | undefined,
): Promise<string> {
  if (tab?.id !== undefined && tab.id >= 0) {
    try {
      const [injection] = await browser.scripting.executeScript({
        target: { tabId: tab.id, frameIds: [info.frameId ?? 0] },
        func: readSelection,
      });
      const text = injection?.result;
      if (typeof text === "string" && text.trim()) return text;
    } catch {
      // Not allowed there
    }
  }
  return info.selectionText ?? "";
}

/** Runs in the page: the text selected in a text field, or else in the page. */
function readSelection(): string {
  const field = document.activeElement;
  if (
    field instanceof HTMLTextAreaElement ||
    field instanceof HTMLInputElement
  ) {
    try {
      const { selectionStart: start, selectionEnd: end } = field;
      if (start !== null && end !== null && start < end) {
        return field.value.slice(start, end);
      }
    } catch {
      // A field without a selection, such as an email field
    }
  }
  return getSelection()?.toString() ?? "";
}
