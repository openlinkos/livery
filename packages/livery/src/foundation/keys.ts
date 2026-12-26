import type { shortcut } from "@openlinkos/livery-spec/runtime";
import { useSyncExternalStore } from "react";
import { report } from "./report.ts";

type KeyWord = keyof typeof shortcut.messages;

/** One key as it is shown: a sign, whose name is only spoken, or its name, or the character on it. */
export type KeyCap =
  | { readonly sign: string; readonly word: KeyWord }
  | { readonly word: KeyWord }
  | { readonly character: string };

/** Whether `mod` is the command key here. For event handlers; a component that draws it uses the hook. */
export const isApple = () => /Mac|iPhone|iPad|iPod/.test(navigator.platform);
const never = () => () => {};

/** Whether this computer has a command key. The server does not know; the browser puts it right. */
export const useApple = () => useSyncExternalStore(never, isApple, () => false);

/** The names, with what stands on the key of a Mac and of other computers. */
const caps: Readonly<Record<string, KeyCap | readonly [mac: KeyCap, others: KeyCap]>> = {
  ctrl: [{ sign: "⌃", word: "control" }, { word: "ctrl" }],
  alt: [{ sign: "⌥", word: "option" }, { word: "alt" }],
  shift: [{ sign: "⇧", word: "shift" }, { word: "shift" }],
  mod: [{ sign: "⌘", word: "command" }, { word: "ctrl" }],
  enter: [{ sign: "↩", word: "enter" }, { word: "enter" }],
  escape: { word: "escape" },
  tab: { word: "tab" },
  space: { word: "space" },
  backspace: [{ sign: "⌫", word: "backspace" }, { word: "backspace" }],
  delete: { word: "delete" },
  up: { sign: "↑", word: "up" },
  down: { sign: "↓", word: "down" },
  left: { sign: "←", word: "left" },
  right: { sign: "→", word: "right" },
  home: { word: "home" },
  end: { word: "end" },
  "page-up": { word: "pageUp" },
  "page-down": { word: "pageDown" },
  plus: { sign: "+", word: "plus" },
};

/** The order in which they are written, on a Mac and elsewhere. */
const modifiers = ["ctrl", "alt", "shift", "mod"];
const modifiersElsewhere = ["mod", "ctrl", "alt", "shift"];

/** `mod+k` or `g m`, as the steps that are pressed one after the other, each with its keys. */
export function readKeys(keys: string, apple: boolean): readonly (readonly KeyCap[])[] {
  const order = apple ? modifiers : modifiersElsewhere;
  return keys
    .trim()
    .split(/\s+/)
    .map((step) => {
      const names = step
        .split("+")
        .filter(Boolean)
        .map((name) => (name.length > 1 ? name.toLowerCase() : name));
      const held = order.filter((name) => names.includes(name));
      // Without a command key, `mod` is Ctrl, and one key is not held twice.
      const once = apple ? held : held.filter((n) => n !== "ctrl" || !held.includes("mod"));
      return [...once, ...names.filter((name) => !order.includes(name))].map((name) =>
        capOf(name, apple),
      );
    });
}

function capOf(name: string, apple: boolean): KeyCap {
  const cap = Object.hasOwn(caps, name) ? caps[name] : undefined;
  if (cap) return "length" in cap ? cap[apple ? 0 : 1] : cap;
  const known = [...name].length === 1 || /^f([1-9]|1\d|2[0-4])$/.test(name);
  if (!known) report(`"${name}" is not the name of a key. The page of Shortcut lists them.`);
  // “ß” would become two letters.
  const upper = name.toUpperCase();
  return { character: upper.length === name.length ? upper : name };
}

const values: Readonly<Record<string, string>> = {
  enter: "Enter",
  escape: "Escape",
  tab: "Tab",
  space: " ",
  backspace: "Backspace",
  delete: "Delete",
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  home: "Home",
  end: "End",
  "page-up": "PageUp",
  "page-down": "PageDown",
  plus: "+",
};

const lower = (step: string) => step.trim().toLowerCase().split("+").filter(Boolean);
const isLetter = (key: string) => /^[a-z]$/.test(key);

interface Key {
  readonly isComposing?: boolean;
  readonly keyCode: number;
  readonly nativeEvent?: { readonly isComposing: boolean };
}

/**
 * Whether a key belongs to the input of a Chinese, Japanese or Korean word, such as the Enter that
 * ends it. Whatever acts on a key in a text field asks this first. `isComposing` is not enough:
 * Safari ends the word before it reports the key, and then only the code tells.
 */
export function isOfInputMethod({ isComposing, keyCode, nativeEvent }: Key): boolean {
  return Boolean(isComposing || nativeEvent?.isComposing) || keyCode === 229;
}

/** Whether an event is the press of these keys, written as in `Shortcut`. Only for one step. */
export function isPressed(event: KeyboardEvent, keys: string): boolean {
  const names = lower(keys);
  const key = names.find((name) => !modifiers.includes(name)) ?? "";
  const apple = isApple();
  const mod = names.includes("mod");
  if (isOfInputMethod(event)) return false;
  if (event.metaKey !== (apple && mod)) return false;
  if (event.ctrlKey !== (names.includes("ctrl") || (!apple && mod))) return false;
  if (event.altKey !== names.includes("alt")) return false;
  // On many keyboards it takes Shift to type a slash, so for a sign it is not looked at.
  const sign = key.length === 1 && !isLetter(key);
  if (event.shiftKey !== names.includes("shift") && !sign) return false;
  const typed = event.key.toLowerCase();
  if (typed === (values[key] ?? key).toLowerCase()) return true;
  // A keyboard for another writing has no K, but a key where the K would be.
  return isLetter(key) && !isLetter(typed) && event.code === `Key${key.toUpperCase()}`;
}

/** The keys as `aria-keyshortcuts` wants them. It knows no keys that are pressed in turn. */
export function useKeyShortcuts(keys: string | undefined): string | undefined {
  const apple = useApple();
  if (!keys || /\s/.test(keys.trim())) return undefined;
  const names: Readonly<Record<string, string>> = {
    ...values,
    mod: apple ? "Meta" : "Control",
    ctrl: "Control",
    alt: "Alt",
    shift: "Shift",
    space: "Space",
    plus: "Plus",
  };
  return lower(keys)
    .map((name) => names[name] ?? name.toUpperCase())
    .join("+");
}
