import { useEffect, useRef } from "react";

/** How long a person has not typed before the words count as finished, in milliseconds. */
const pause = 300;

/**
 * Gives the words to ask a server for: once a person stops typing, or at once with `now`, and the
 * same words only once. Words that the project sets itself are not given back to it. The props that
 * it returns belong to the input: what an input method shows on the way to a word is no word yet.
 */
export function useCommit(words: string, give: ((words: string) => void) | undefined) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const composing = useRef(false);
  const known = useRef(words);
  const latest = useRef({ words, give });
  useEffect(() => {
    latest.current = { words, give };
    if (timer.current === undefined && !composing.current) known.current = words;
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const now = (finished: string) => {
    clearTimeout(timer.current);
    timer.current = undefined;
    if (finished === known.current) return;
    known.current = finished;
    latest.current.give?.(finished);
  };
  const soon = () => {
    clearTimeout(timer.current);
    // They are read when the time has come: the project may have changed or refused them.
    if (!composing.current) timer.current = setTimeout(() => now(latest.current.words), pause);
  };
  return {
    now,
    soon,
    composition: {
      onCompositionStart: () => {
        composing.current = true;
        clearTimeout(timer.current);
      },
      onCompositionEnd: () => {
        composing.current = false;
        soon();
      },
    },
  };
}
