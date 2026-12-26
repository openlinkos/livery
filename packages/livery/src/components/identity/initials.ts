/**
 * One or two characters that stand for a name: the first letter of the first and the last word. A
 * name without spaces has one, so “周晓雨” is “周”. Empty when the name has no letter and no digit.
 */
export function initialsOf(name: string, locale: string): string {
  const words = name
    .split(/\s+/)
    .map((word) => /[\p{L}\p{N}]\p{M}*/u.exec(word)?.[0] ?? "")
    .filter(Boolean);
  const [first = ""] = words;
  const last = words.length > 1 ? (words.at(-1) ?? "") : "";
  return (first + last).toLocaleUpperCase(locale);
}
