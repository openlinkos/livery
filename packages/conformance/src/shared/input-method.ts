import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { settled } from "../mount.ts";
import { recorder } from "../suite.ts";
import type { Check, ConformanceTarget } from "../target.ts";

/**
 * What comes first when a person ends a Chinese, Japanese or Korean word with Enter. Safari reports
 * the end of the word before the key, and then only the code 229 tells what the key was for.
 */
export const endsOfWords = ["the key first", "the word first"] as const;

/**
 * Types more words and presses Enter, both before the page does anything else. Two keys that come
 * from outside have a pause between them on a busy machine, as if the person had stopped typing.
 */
export async function typeAndEnter(field: HTMLElement, words: string): Promise<void> {
  field.focus();
  document.execCommand("insertText", false, words);
  await null;
  const key = { key: "Enter", code: "Enter", keyCode: 13, bubbles: true, cancelable: true };
  field.dispatchEvent(new KeyboardEvent("keydown", key));
  await null;
}

/** Types a word in the way of an input method and ends it with Enter. */
export async function enterWord(
  field: HTMLElement,
  word: string,
  first: (typeof endsOfWords)[number],
): Promise<void> {
  const tell = (type: string) =>
    field.dispatchEvent(new CompositionEvent(type, { bubbles: true, data: word }));
  const enter = (isComposing: boolean) =>
    field.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        code: "Enter",
        keyCode: 229,
        bubbles: true,
        cancelable: true,
        isComposing,
      }),
    );
  field.focus();
  tell("compositionstart");
  await userEvent.fill(field, word);
  if (first === "the key first") enter(true);
  tell("compositionend");
  if (first === "the word first") enter(false);
}

/** `start` shows the component and gives the field. `call` is for what Enter does in it otherwise. */
export function composingCheck(
  start: (target: ConformanceTarget, call: () => void) => Promise<HTMLElement>,
  word = "北京",
): Omit<Check, "id"> {
  return {
    requires: "does nothing on the Enter that ends a Chinese or Japanese word, in every browser",
    async run(target) {
      for (const first of endsOfWords) {
        const calls = recorder();
        const field = await start(target, calls.call);
        await enterWord(field, word, first);
        await settled();
        expect(calls.count, `calls after Enter, ${first}`).toBe(0);
        expect(field.isConnected, `the field is there, ${first}`).toBe(true);
      }
    },
  };
}
