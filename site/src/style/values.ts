import { once } from "../documents.ts";
import { variableOf } from "./roles.ts";

/** The values of a style, by role: `color-accent-fill`. Written by scripts/values.ts. */
export interface Values {
  readonly light: Readonly<Record<string, string>>;
  readonly dark: Readonly<Record<string, string>>;
  /** Only what is another value there. */
  readonly compact: Readonly<Record<string, string>>;
}

const files = import.meta.glob<Values>("../values/*.generated.json", { import: "default" });
const none: Values = { light: {}, dark: {}, compact: {} };
const base = () => files["../values/base.generated.json"]?.() ?? Promise.resolve(none);

/** What a style decides, and what the base says where it decides nothing. */
export const valuesOf = once(async (name): Promise<Values> => {
  const [under, own] = await Promise.all([base(), files[`../values/${name}.generated.json`]?.()]);
  if (!own) return under;
  return {
    light: { ...under.light, ...own.light },
    dark: { ...under.dark, ...own.dark },
    compact: { ...under.compact, ...own.compact },
  };
});

/** The value of a role as it stands in the sheet, and shorter where the unit is known. */
export const valueIn = (values: Readonly<Record<string, string>>, role: string): string =>
  (values[variableOf(role).slice("--lv-".length)] ?? "").replace(/^oklch\((.*)\)$/, "$1");
