import type { ComponentName } from "@openlinkos/livery-spec";
import { beside, type Flaw } from "../flaws.tsx";

/** For a field that gives its words by itself after a pause: what Enter gives is too early. */
export const earlyWord = (name: ComponentName, give: string): Flaw => ({
  component: beside(name, (props) => {
    const listen = ({ key, keyCode, isComposing, target }: KeyboardEvent) => {
      if (key !== "Enter" || keyCode !== 229 || isComposing) return;
      (props[give] as (words: string) => void)((target as HTMLInputElement).value);
    };
    addEventListener("keydown", listen);
    return () => removeEventListener("keydown", listen);
  }),
  because: "right after Enter, the word first",
});

/** `act` does what Enter does in the field when no word is being entered. */
export function composingFlaws(
  name: ComponentName,
  act: () => void,
): Readonly<Record<string, Flaw>> {
  const onEnter = (counts: (event: KeyboardEvent) => boolean) =>
    beside(name, () => {
      const listen = (event: KeyboardEvent) => {
        if (event.key === "Enter" && counts(event)) act();
      };
      addEventListener("keydown", listen);
      return () => removeEventListener("keydown", listen);
    });
  return {
    "Enter counts while a word is entered": {
      component: onEnter(({ isComposing }) => isComposing),
      because: "after Enter, the key first",
    },
    "Enter counts when the word has ended just before": {
      component: onEnter(({ isComposing, keyCode }) => !isComposing && keyCode === 229),
      because: "after Enter, the word first",
    },
  };
}
