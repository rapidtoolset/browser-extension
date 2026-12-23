import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Messages = Record<
  string,
  { message: string; placeholders?: Record<string, { content: string }> }
>;

const FOLDER = "public/_locales";
const read = (locale: string) =>
  JSON.parse(
    readFileSync(`${FOLDER}/${locale}/messages.json`, "utf8"),
  ) as Messages;
const english = read("en");
/** What each placeholder stands for, without its example, which is translated */
const contents = (placeholders: Messages[string]["placeholders"] = {}) =>
  Object.entries(placeholders).map(([name, { content }]) => [name, content]);
const placeholdersIn = (message: string) =>
  (message.match(/\$\w+\$|%s/g) ?? []).sort();

describe.each(readdirSync(FOLDER))("%s", (locale) => {
  const messages = read(locale);

  it("has every message, with its placeholders", () => {
    expect(Object.keys(messages)).toEqual(Object.keys(english));
    for (const [key, { message, placeholders }] of Object.entries(english)) {
      expect(messages[key]!.message.trim(), key).not.toBe("");
      expect(placeholdersIn(messages[key]!.message), key).toEqual(
        placeholdersIn(message),
      );
      expect(contents(messages[key]!.placeholders), key).toEqual(
        contents(placeholders),
      );
    }
  });
});
