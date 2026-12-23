import { getLocale } from "./i18n";
import type { Tool } from "./types";

/** The website, whose tools the extension opens and whose public API it uses (its host permission) */
export const WEBSITE_URL = "https://rapidtoolset.com";

/** The tool's page on the website, in the browser's language. */
export function getToolUrl(alias: string): string {
  return `${WEBSITE_URL}/${getLocale()}/tool/${alias}`;
}

/**
 * The tool alone, without the website's header and footer, padded by
 * `padding` pixels instead of the website's default: for showing it inside
 * the extension.
 */
export function getEmbedUrl(tool: Tool, padding: number): string {
  return `${WEBSITE_URL}/${getLocale()}/embed/${tool.alias}?padding=${padding}`;
}

/**
 * The website's feedback page suggesting a tool for `query`, which the
 * website's search links to when it finds nothing.
 */
export function getSuggestToolUrl(query: string): string {
  const params = new URLSearchParams({ suggest: query });
  return `${WEBSITE_URL}/${getLocale()}/feedback?${params}`;
}
