// Pieces of text that follow each other in one line, such as a name and a number behind it.

/** Two pieces of text beside each other in a line, with what is between them. */
export interface Neighbours {
  /** The two, as a message names them. */
  readonly words: string;
  /** Pixels between them, without the spaces in the text. Undefined when they are on two lines. */
  readonly gap: number | undefined;
  /** Without a space in the text, so that they are read out as one word. */
  readonly joined: boolean;
}

/** The text runs on from one to the other. A box that is no part of the text ends a word as well. */
function runsOn(first: Text, second: Text): boolean {
  const range = document.createRange();
  range.setStart(first, 0);
  range.setEnd(second, 0);
  const around = range.commonAncestorContainer;
  const isText = (from: Element | null): boolean =>
    from === null ||
    from === around ||
    (getComputedStyle(from).display === "inline" && isText(from.parentElement));
  return isText(first.parentElement) && isText(second.parentElement);
}

function boxesOf(text: Text): DOMRect[] {
  const range = document.createRange();
  range.selectNodeContents(text);
  return [...range.getClientRects()].filter(({ width }) => width > 0);
}

/** The least room between two texts where they share a line. */
function gapOf(first: Text, second: Text): number | undefined {
  const others = boxesOf(second);
  const gaps = boxesOf(first).flatMap((one) =>
    others
      .filter(({ top, bottom }) => Math.min(bottom, one.bottom) - Math.max(top, one.top) > 1)
      .map((other) => Math.max(other.left - one.right, one.left - other.right, 0)),
  );
  return gaps.length > 0 ? Math.min(...gaps) : undefined;
}

// Chinese and Japanese put no spaces between words.
const letter = /[\p{L}\p{N}]/u;
const withoutSpaces = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const endsWord = (sign = "") => letter.test(sign) && !withoutSpaces.test(sign);

/** All pairs on the page. */
export function neighbours(): Neighbours[] {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const found: Neighbours[] = [];
  let last: Text | undefined;
  let spaced = false;
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    if (!text.parentElement?.checkVisibility()) continue;
    if (text.data.trim() === "") {
      spaced ||= text.data !== "";
      continue;
    }
    if (last && runsOn(last, text)) {
      found.push({
        words: `“${last.data.trim().slice(-20)}” and “${text.data.trim().slice(0, 20)}”`,
        gap: gapOf(last, text),
        joined: !spaced && endsWord([...last.data].at(-1)) && endsWord([...text.data][0]),
      });
    }
    last = text;
    spaced = false;
  }
  return found;
}
