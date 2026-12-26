import type { ComponentName } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { type AnyProps, mount, settled } from "../mount.ts";
import { recorder } from "../suite.ts";
import type { Check } from "../target.ts";

interface Emptying {
  readonly props: AnyProps;
  readonly value: unknown;
  /** The words or the number that a person sees as the value. */
  readonly shown: () => string;
  /** Goes to the control and takes away what is in it, as a person does with the keyboard. */
  readonly empty: () => Promise<void>;
}

/** For a control whose text a person can always take away, whether the project wants that or not. */
export function emptiedCheck(
  name: ComponentName,
  { props, value, shown, empty }: Emptying,
): Omit<Check, "id"> {
  const leave = async () => {
    (document.activeElement as HTMLElement | null)?.blur();
    await settled();
  };
  return {
    requires:
      "gives `null` only when it is `clearable`. Otherwise the project keeps its value, and the control shows it again when a person leaves it empty",
    async run(target) {
      const kept = recorder<unknown>();
      await mount(target, name, { ...props, value, onValueChange: kept.call });
      const before = shown();
      await empty();
      expect(kept.values, "what it gives without `clearable`").not.toContain(null);
      expect(shown(), "what it shows while it is empty").not.toBe(before);
      await leave();
      expect(shown(), "what it shows after leaving").toBe(before);

      await mount(target, name, { ...props, defaultValue: value });
      await empty();
      await leave();
      expect(shown(), "after leaving, when it keeps the value itself").not.toBe(before);

      const cleared = recorder<unknown>();
      const clearable = { ...props, clearable: true, onValueChange: cleared.call };
      const { update } = await mount(target, name, { ...clearable, value });
      await empty();
      expect(cleared.values.at(-1), "what it gives with `clearable`").toBeNull();
      await update({ ...clearable, value: null });
      await leave();
      expect(shown(), "after leaving, with `clearable`").not.toBe(before);
    },
  };
}
