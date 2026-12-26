import type { LogLine } from "@openlinkos/livery-spec/runtime";
import { useDeferredValue, useMemo } from "react";
import { patternOf } from "../../lists/words.ts";
import { plainText } from "./plain-text.ts";

/** The places of the lines that have the words, also in the name of what wrote them. */
export function useFound(lines: readonly LogLine[], words: string) {
  // Typing goes on while a long log is searched.
  const wanted = useDeferredValue(words);
  return useMemo(() => {
    const places: number[] = [];
    if (wanted === "") return places;
    const pattern = patternOf(wanted);
    for (const [place, line] of lines.entries()) {
      if (plainText(line).search(pattern) >= 0) places.push(place);
    }
    return places;
  }, [lines, wanted]);
}

/** The text in pieces: every second one is what is looked for. */
export function pieces(text: string, words: string): readonly string[] {
  if (words === "") return [text];
  const found: string[] = [];
  let reached = 0;
  for (const { 0: match, index } of text.matchAll(patternOf(words))) {
    found.push(text.slice(reached, index), match);
    reached = index + match.length;
  }
  return [...found, text.slice(reached)];
}
