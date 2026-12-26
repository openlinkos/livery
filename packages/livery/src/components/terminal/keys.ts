import type { Terminal as XTerm } from "@xterm/xterm";
import { isOfInputMethod } from "../../foundation/index.ts";

interface Keys {
  /** Nobody types here, so the keys move through the text. */
  readonly locked: boolean;
  /** Does what a key means for a recording. Returns whether it means something. */
  readonly play?: ((key: string) => boolean) | undefined;
}

/** Whether an event asks to find something. Ctrl and F alone belongs to a program that listens. */
export const isFind = (
  {
    key,
    metaKey,
    ctrlKey,
    shiftKey,
    altKey,
  }: Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">,
  locked: boolean,
) => key.toLowerCase() === "f" && !altKey && (metaKey || (ctrlKey && (shiftKey || locked)));

/** Decides what happens with a key before the program gets it. */
export function handleKeys(terminal: XTerm, { locked, play }: Keys) {
  let escaped = false;
  const moves: Readonly<Record<string, () => void>> = {
    ArrowUp: () => terminal.scrollLines(-1),
    ArrowDown: () => terminal.scrollLines(1),
    PageUp: () => terminal.scrollPages(-1),
    PageDown: () => terminal.scrollPages(1),
    Home: () => terminal.scrollToTop(),
    End: () => terminal.scrollToBottom(),
  };
  const sideways = (letters: number) => () =>
    terminal.element?.parentElement?.scrollBy({ left: letters * 8 });
  const shifted: Readonly<Record<string, () => void>> = {
    ArrowLeft: sideways(-8),
    ArrowRight: sideways(8),
  };

  /** Returns what xterm.js is to do with the event: nothing when it is done here. */
  terminal.attachCustomKeyEventHandler((event) => {
    const { key, shiftKey } = event;
    if (event.type !== "keydown" || isOfInputMethod(event)) return true;
    const control = event.ctrlKey || event.metaKey || event.altKey;

    // The program gets the tab key, so there has to be another way out.
    if (key === "Tab" && !control && (locked || escaped)) {
      escaped = false;
      return false;
    }
    if (key !== "Shift") escaped = key === "Escape" && !control && !shiftKey;

    // What is around the terminal hears it, and opens the field.
    if (isFind(event, locked)) return false;

    const done = (act: () => void) => {
      event.preventDefault();
      act();
      return false;
    };
    // Ctrl and C belongs to the program. With Shift it copies, as in other terminals.
    if (event.ctrlKey && key.toLowerCase() === "c" && (shiftKey || locked)) {
      return done(() => copySelection(terminal));
    }
    if (!locked) return true;
    if (event.ctrlKey && key.toLowerCase() === "a") return done(() => terminal.selectAll());
    if (control) return true;
    if (play && !shiftKey && play(key)) return done(() => {});
    const move = (shiftKey ? shifted : moves)[key];
    return move ? done(move) : true;
  });
}

export function copySelection(terminal: XTerm) {
  const text = terminal.getSelection();
  if (!text) return;
  // Pages without encryption have no clipboard to write to. xterm.js answers the older command.
  const { clipboard } = navigator as { readonly clipboard?: Clipboard };
  if (!clipboard) document.execCommand("copy");
  else clipboard.writeText(text).catch(() => document.execCommand("copy"));
}
