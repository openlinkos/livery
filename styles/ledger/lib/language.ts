/**
 * Ledger has no words of its own. What it does itself with those of the project, such as putting names in
 * order, follows the language of the page: `lang` on `<html>`.
 */
export const language = (): string | undefined =>
  typeof document === "undefined" ? undefined : document.documentElement.lang || undefined;

/** Chinese and Japanese have marks of their own between words, as wide as a sign. */
const wide = () => /^(zh|ja)\b/.test(language() ?? "");

/** Several names or values after each other. */
export const inRow = (parts: string[]) => parts.join(wide() ? "、" : ", ");

/** A name, and what belongs to it. */
export const named = (name: string, value: string) => `${name}${wide() ? "：" : ": "}${value}`;

/** How much room words take, in letters. A sign of Chinese, Japanese or Korean is as wide as two. */
export const lettersOf = (words: string) =>
  [...words].reduce(
    (sum, sign) =>
      sum +
      (/[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}\p{sc=Hang}\u3000-\u303f\uff00-\uff60]/u.test(sign)
        ? 2
        : 1),
    0,
  );
