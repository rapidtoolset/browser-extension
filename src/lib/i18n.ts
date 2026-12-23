import type { Locale as DateFnsLocale } from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import { browser } from "wxt/browser";

type MessageKey = Parameters<typeof browser.i18n.getMessage>[0];

/** A string from public/_locales in the browser's language, or in English. */
export function t(key: MessageKey, substitutions?: string | string[]): string {
  return browser.i18n.getMessage(key, substitutions) || key;
}

/**
 * The website's languages, by its codes. Each has a public/_locales folder,
 * Norwegian ("no") as "nb", the code browsers use for it: Chrome doesn't pick
 * up a "no" folder.
 */
const LOCALES = [
  "en",
  "fr",
  "de",
  "it",
  "no",
  "ru",
  "es",
  "pt",
  "sv",
  "fi",
  "pl",
  "ar",
  "nl",
  "tr",
  "el",
  "ja",
] as const;

export type Locale = (typeof LOCALES)[number];

/** The browser's language if the website has it, else English: for the website's pages and API. */
export function getLocale(): Locale {
  const [language = ""] = browser.i18n.getUILanguage().toLowerCase().split("-");
  const locale = language === "nb" ? "no" : language;
  return LOCALES.find((supported) => supported === locale) ?? "en";
}

/**
 * Loaded on demand, as each page needs one of them (together they weigh over
 * 100 kB). English is date-fns's built-in default.
 */
const DATE_FNS_LOCALES: Record<
  Exclude<Locale, "en">,
  () => Promise<DateFnsLocale>
> = {
  fr: async () => (await import("date-fns/locale/fr")).fr,
  de: async () => (await import("date-fns/locale/de")).de,
  it: async () => (await import("date-fns/locale/it")).it,
  no: async () => (await import("date-fns/locale/nb")).nb,
  ru: async () => (await import("date-fns/locale/ru")).ru,
  es: async () => (await import("date-fns/locale/es")).es,
  pt: async () => (await import("date-fns/locale/pt")).pt,
  sv: async () => (await import("date-fns/locale/sv")).sv,
  fi: async () => (await import("date-fns/locale/fi")).fi,
  pl: async () => (await import("date-fns/locale/pl")).pl,
  ar: async () => (await import("date-fns/locale/ar")).ar,
  nl: async () => (await import("date-fns/locale/nl")).nl,
  tr: async () => (await import("date-fns/locale/tr")).tr,
  el: async () => (await import("date-fns/locale/el")).el,
  ja: async () => (await import("date-fns/locale/ja")).ja,
};

let dateFnsLocale = enUS;

/** Loads the date-fns locale of the browser's language, for getDateFnsLocale(). */
export async function loadDateFnsLocale(): Promise<void> {
  const locale = getLocale();
  if (locale !== "en") dateFnsLocale = await DATE_FNS_LOCALES[locale]();
}

/** The date-fns locale for dates in the browser's language (English until loadDateFnsLocale() is done). */
export function getDateFnsLocale(): DateFnsLocale {
  return dateFnsLocale;
}
