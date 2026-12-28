/**
 * The languages in which the example can be read. All of its words come from `text.ts`, and the names of its
 * records from `data`. A style that has a word of its own is found by reading the example in Chinese.
 */
export const languages = { en: "English", zh: "中文" } as const;
export type Language = keyof typeof languages;

const kept = "livery-example-language";

function chosen(): Language {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem(kept) === "zh"
      ? "zh"
      : "en";
  } catch {
    // A page in a frame can be kept from storing anything.
    return "en";
  }
}

/** It is asked for once, before anything is drawn. Another language needs a reload. */
export const language: Language = chosen();

/** What the page says about itself, so that a browser, a screen reader and a style know the language. */
export const languageTag = { en: "en", zh: "zh-CN" }[language];

/** Goes on in another language. The page is loaded again, because every word is asked for once. */
export function speak(next: Language) {
  if (next === language) return;
  window.sessionStorage.setItem(kept, next);
  window.location.reload();
}
