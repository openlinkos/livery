import type { ComponentName } from "@openlinkos/livery-spec";
import { type Flaw, withProps } from "../flaws.tsx";

/** What goes wrong with a control that is emptied. `name` is the component. */
export function emptiedFlaws(name: ComponentName): Readonly<Record<string, Flaw>> {
  return {
    "it always gives null": {
      component: withProps(name, () => ({ clearable: true })),
      because: "without `clearable`",
    },
    "it never gives null": {
      component: withProps(name, () => ({ clearable: false })),
      because: "with `clearable`",
    },
    "it stays empty": {
      component: withProps(name, ({ value, defaultValue }) => ({
        value: undefined,
        defaultValue: value ?? defaultValue,
      })),
      because: "after leaving",
    },
  };
}
