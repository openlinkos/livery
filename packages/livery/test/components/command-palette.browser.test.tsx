import "@openlinkos/livery/base.css";
import { CommandPalette } from "@openlinkos/livery";
import { suites } from "@openlinkos/livery-conformance";
import { useEffect, useState } from "react";
import { type Flaw, noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { composingFlaws } from "../shared/input-method.tsx";

type Entries = readonly Readonly<Record<string, unknown>>[];
type Call = (value?: unknown) => void;

const part = (name: string) =>
  document.querySelectorAll<HTMLElement>(`[data-livery="command-palette.${name}"]`);

const withEntries = (change: (entry: Entries[number]) => object) =>
  withProps("CommandPalette", ({ items }) => ({
    items: (items as Entries).map((entry) => ({ ...entry, ...change(entry) })),
  }));

/** The right palette on a page where something happens before a key or a press gets to it. */
const where = (listener: (event: KeyboardEvent) => void) =>
  // biome-ignore lint/correctness/noComponentHookFactories: called at module level only
  function Flawed(props: Readonly<Record<string, unknown>>) {
    useEffect(() => {
      document.addEventListener("keydown", listener, { capture: true });
      return () => document.removeEventListener("keydown", listener, { capture: true });
    }, []);
    return <CommandPalette items={[]} {...props} />;
  };

/** In which a key never arrives. */
const without = (key: string) => where((event) => event.key === key && event.stopPropagation());

const flaw = (component: Flaw["component"], because: string): Flaw => ({ component, because });

/** Listens before everything else on the page. */
function Eager(props: Readonly<Record<string, unknown>>) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const listen = ({ key }: KeyboardEvent) => key === "k" && setOpen(true);
    window.addEventListener("keydown", listen, { capture: true });
    return () => window.removeEventListener("keydown", listen, { capture: true });
  }, []);
  return <CommandPalette items={[]} {...props} open={open} />;
}

noticesFlaws(suites.commandPalette, {
  semantics: {
    "the field does not say what it controls": flaw(
      spoiled("CommandPalette", () => part("control")[0]?.removeAttribute("aria-controls")),
      "aria-controls",
    ),
    "a group has no name": flaw(
      spoiled("CommandPalette", () => {
        for (const group of part("group")) group.removeAttribute("aria-labelledby");
      }),
      "Pages",
    ),
  },
  open: {
    "it stays closed": flaw(
      withProps("CommandPalette", () => ({ open: false })),
      "open after a press on the trigger",
    ),
    "it says twice that it closed": flaw(
      withProps("CommandPalette", ({ onOpenChange }) => ({
        onOpenChange: (open: unknown) => {
          (onOpenChange as Call)(open);
          if (!open) (onOpenChange as Call)(open);
        },
      })),
      "onOpenChange",
    ),
  },
  "gives-way": {
    "it opens whatever else uses the keys": flaw(Eager, "open where the keys mean something else"),
  },
  find: {
    "it does not know other words": flaw(
      withEntries(() => ({ keywords: undefined })),
      "typed: “preferences”",
    ),
    "it finds everything": flaw(
      withEntries(() => ({ always: true })),
      "typed: “settings”",
    ),
  },
  move: {
    "Down does nothing": flaw(without("ArrowDown"), "after Down"),
  },
  take: {
    "Enter does nothing": flaw(without("Enter"), "after Enter"),
    "what is not available can be done": flaw(
      withEntries(() => ({ disabled: false })),
      "not available",
    ),
    "it stays open during the action": flaw(
      withProps("CommandPalette", () => ({ open: true })),
      "open after",
    ),
  },
  fast: {
    "it takes the first entry": flaw(
      where(({ key }) => {
        if (key === "r") part("entry")[0]?.click();
      }),
      "taken",
    ),
  },
  space: {
    "Space takes the first entry": flaw(
      where(({ key }) => {
        if (key === " ") part("entry")[0]?.click();
      }),
      "calls after Space",
    ),
  },
  composing: composingFlaws("CommandPalette", () => part("entry")[0]?.click()),
  link: {
    "it is not a link": flaw(
      withEntries(() => ({ href: undefined })),
      "element",
    ),
  },
  text: {
    "the text is still there the next time": flaw(
      withProps("CommandPalette", ({ onSearchChange }) => ({
        onSearchChange: (text: unknown) => text !== "" && (onSearchChange as Call)(text),
      })),
      "onSearchChange",
    ),
  },
  asking: {
    "it asks at every key": flaw(
      withProps("CommandPalette", ({ onSearchCommit }) => ({ onSearchChange: onSearchCommit })),
      "words before a pause",
    ),
    "it never asks": flaw(
      withProps("CommandPalette", () => ({ onSearchCommit: undefined })),
      "words after a pause",
    ),
  },
  server: {
    "it hides what the server found": flaw(
      withEntries(() => ({ always: false })),
      "typed: “xyz”",
    ),
    "it says too early that there is nothing": flaw(
      withProps("CommandPalette", () => ({ busy: false })),
      "aria-busy",
    ),
  },
  many: {
    "it shows only what fits": flaw(
      withProps("CommandPalette", ({ items }) => ({ items: (items as Entries).slice(0, 20) })),
      "entries",
    ),
  },
  announced: {
    "the number changes in silence": flaw(
      spoiled("CommandPalette", () => {
        document.querySelector('[role="status"]')?.setAttribute("aria-live", "off");
      }),
      "with four entries",
    ),
  },
});
