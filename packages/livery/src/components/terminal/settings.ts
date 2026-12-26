import { type TerminalSettings, terminalTextSize } from "@openlinkos/livery-spec/runtime";
import type { Terminal as XTerm } from "@xterm/xterm";
import { type RefObject, useEffect } from "react";
import { report, useLivery } from "../../foundation/index.ts";
import { copySelection } from "./keys.ts";

const { min, max } = terminalTextSize;

/** What the person has chosen for terminals, within what can be read. */
export function usePerson(): TerminalSettings {
  const { terminal } = useLivery();
  const { textSize } = terminal;
  const isOutside = textSize !== undefined && !(textSize >= min && textSize <= max);
  useEffect(() => {
    if (isOutside) {
      report(
        `The textSize of terminals goes from ${min} to ${max} pixels. ${textSize} is not in it.`,
      );
    }
  }, [isOutside, textSize]);
  if (!isOutside) return terminal;
  const nearest = Math.min(max, Math.max(min, textSize));
  return { ...terminal, textSize: Number.isNaN(nearest) ? undefined : nearest };
}

/**
 * Copies what a person has selected, when they let go of it, and pastes with the right button. With
 * Shift the menu of the browser comes, and a program that listens to the mouse gets the button.
 */
export function useCopyOnSelect(
  terminal: XTerm | undefined,
  screen: RefObject<HTMLElement | null>,
  { copies, locked }: { readonly copies: boolean; readonly locked: boolean },
): void {
  useEffect(() => {
    const element = screen.current;
    if (!terminal || !element || !copies) return;
    const down = ({ button }: PointerEvent) => {
      if (button !== 0) return;
      // The terminal ends the selection when it hears of it, which is after this.
      const up = () => setTimeout(() => copySelection(terminal));
      window.addEventListener("pointerup", up, { once: true });
    };
    const menu = (event: MouseEvent) => {
      const { clipboard } = navigator as { readonly clipboard?: Clipboard };
      const isTaken = terminal.modes.mouseTrackingMode !== "none";
      if (locked || event.shiftKey || isTaken || !clipboard?.readText) return;
      event.preventDefault();
      event.stopPropagation();
      // A person can refuse it, and then nothing is pasted.
      clipboard.readText().then(
        (text) => terminal.paste(text),
        () => {},
      );
    };
    element.addEventListener("pointerdown", down);
    element.addEventListener("contextmenu", menu, { capture: true });
    return () => {
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("contextmenu", menu, { capture: true });
    };
  }, [terminal, screen, copies, locked]);
}
