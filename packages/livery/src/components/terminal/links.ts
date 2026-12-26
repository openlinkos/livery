import type { ILinkHandler, Terminal as XTerm } from "@xterm/xterm";
import { placesOf, stretchAt } from "./lines.ts";

/**
 * An address in plain text. It ends at a space, a quote or a bracket that opens around it, and before
 * a letter or a sign of Chinese, Japanese or Korean, which can follow without a space.
 */
const address =
  /https?:\/\/[^\s"'<>`{}|\\^\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]+/giu;

/** Without what belongs to the sentence around it: a full stop, a bracket that was opened before. */
function withoutEnd(found: string): string {
  let text = found;
  for (;;) {
    const last = text.at(-1) ?? "";
    const opens = { ")": "(", "]": "[" }[last];
    const isOdd = opens !== undefined && text.split(last).length > text.split(opens).length;
    if (!isOdd && !/[.,;:!?*]/.test(last)) return text;
    text = text.slice(0, -1);
  }
}

/** What a link does, whether a program has marked it or it is an address in plain text. */
export function linksOf(terminal: XTerm): ILinkHandler {
  return {
    activate: ({ button }, address) => {
      // Whoever marks a piece of it wants to copy.
      if (button !== 0 || terminal.hasSelection()) return;
      window.open(address, "_blank", "noopener,noreferrer");
    },
    // A program can put an address behind a text. It can lie in the text, so the address is shown.
    hover: ({ target }, address) => {
      if (target instanceof Element) target.closest(".xterm")?.setAttribute("title", address);
    },
    leave: ({ target }) => {
      if (target instanceof Element) target.closest(".xterm")?.removeAttribute("title");
    },
  };
}

/** Makes links of the addresses in plain text. Only the row under the pointer is ever looked at. */
export function findAddresses(terminal: XTerm, links: ILinkHandler): void {
  terminal.registerLinkProvider({
    provideLinks(row, give) {
      const buffer = terminal.buffer.active;
      const line = stretchAt(buffer, row - 1);
      const found = [...line.rows.join("").matchAll(address)].flatMap(({ 0: match, index }) => {
        const text = withoutEnd(match);
        if (!URL.canParse(text)) return [];
        const places = placesOf(buffer, line, index, index + text.length);
        const [first, last] = [places[0], places.at(-1)];
        // It can end in a row before this one.
        if (!first || !last || first.row > row - 1 || last.row < row - 1) return [];
        const range = {
          start: { x: first.start + 1, y: first.row + 1 },
          end: { x: last.end, y: last.row + 1 },
        };
        return [
          {
            text,
            range,
            activate: (event: MouseEvent) => links.activate(event, text, range),
            hover: (event: MouseEvent) => links.hover?.(event, text, range),
            leave: (event: MouseEvent) => links.leave?.(event, text, range),
          },
        ];
      });
      give(found);
    },
  });
}
