import type { CSSProperties } from "react";
import type { ComponentDefinition } from "./definition.ts";
import type { Family } from "./families.ts";

/**
 * How an interface shows in the DOM. Implementations write these attributes, styles select on them,
 * the conformance suite looks for them. This file is the only place that decides them.
 *
 * - A part:   `data-livery="button"` for the root, `data-livery="button.label"` for the others.
 * - A choice: `data-intent="danger"` on the root, for every enum prop that has a value.
 * - A state:  `data-busy` without a value, on the part that has the state, while it holds.
 * - A field of an entry of a list: as a choice or a state, on the part that stands for the entry.
 * - A family: `data-family="field"` on a part whose look is shared.
 * - A value that only the component knows: `--livery-share` on the part, for the style sheet.
 *
 * Names with capitals become words with hyphens: `labelPosition` is `data-label-position`.
 */
export type Attributes = Record<`data-${string}`, string | undefined>;

/**
 * Set on parts that come and go: the first before the first frame, the second while the part leaves.
 * Styles use them for transitions. What else says that something moves is in `motion.ts`.
 */
export const transitionAttributes = ["data-starting-style", "data-ending-style"] as const;

type PartOf<Definition extends ComponentDefinition> = keyof Definition["parts"] & string;

export function hyphenate(name: string): string {
  return name.replace(/(?<=[a-z\d])(?=[A-Z])/g, "-").toLowerCase();
}

export function partName<Definition extends ComponentDefinition>(
  definition: Definition,
  part: PartOf<Definition>,
): string {
  const component = hyphenate(definition.name);
  return part === "root" ? component : `${component}.${part}`;
}

export function partSelector<Definition extends ComponentDefinition>(
  definition: Definition,
  part: PartOf<Definition>,
): string {
  return `[data-livery="${partName(definition, part)}"]`;
}

/** The custom property of a value in `variables`. */
export function variableName(name: string): `--livery-${string}` {
  return `--livery-${hyphenate(name)}`;
}

type VariableOf<Definition extends ComponentDefinition> = keyof NonNullable<
  Definition["variables"]
> &
  string;

/** For React's `style`: the values that a component gives to the style sheet at a part. */
export function partVariables<Definition extends ComponentDefinition>(
  _definition: Definition,
  values: Readonly<Partial<Record<VariableOf<Definition>, string | number | undefined>>>,
): CSSProperties {
  const given = Object.entries(values) as [string, string | number | undefined][];
  return Object.fromEntries(
    given.flatMap(([name, value]) => (value === undefined ? [] : [[variableName(name), value]])),
  ) as CSSProperties;
}

/** The attributes of a value: a word for a choice, nothing or "" for a state. */
function valueAttribute(value: string | boolean | undefined): string | undefined {
  return typeof value === "boolean" ? (value ? "" : undefined) : value;
}

type EnumKeys<Definition extends ComponentDefinition> = {
  [Key in keyof Definition["props"]]: Definition["props"][Key] extends { type: "enum" }
    ? Key
    : never;
}[keyof Definition["props"]];

type EachOf<State> = State extends readonly (infer Each)[] ? Each : State;

/** `true` when one of the places of a state is the root. */
type OnRoot<State> = State extends { on: infer Part extends string }
  ? Part extends "root"
    ? true
    : never
  : true;

type RootStates<Definition extends ComponentDefinition> = {
  [Key in keyof Definition["states"]]: [OnRoot<EachOf<Definition["states"][Key]>>] extends [never]
    ? never
    : Key;
}[keyof Definition["states"]];

/** The choices of the root that come from no prop. */
type RootChoices<Definition extends ComponentDefinition> = Definition["parts"]["root"] extends {
  choices: infer Choices;
}
  ? keyof Choices
  : never;

type RootValues<Definition extends ComponentDefinition> = {
  readonly [Key in EnumKeys<Definition>]: string | undefined;
} & {
  readonly [Key in RootStates<Definition>]: boolean;
} & {
  readonly [Key in RootChoices<Definition>]: string | undefined;
};

/**
 * The attributes of a component's root: every choice and every state, or it does not compile. A
 * state that does not hold is `undefined`, not left out, so that it also clears an attribute of the
 * same name set by the library underneath.
 */
export function rootAttributes<Definition extends ComponentDefinition>(
  definition: Definition,
  values: RootValues<Definition>,
): Attributes {
  return attributes(definition, "root", values);
}

/** The attributes of a part other than the root, with the choices and states it shows itself. */
export function partAttributes<Definition extends ComponentDefinition>(
  definition: Definition,
  part: Exclude<PartOf<Definition>, "root">,
  values: Readonly<Record<string, string | boolean | undefined>> = {},
): Attributes {
  return attributes(definition, part, values);
}

function attributes<Definition extends ComponentDefinition>(
  definition: Definition,
  part: PartOf<Definition>,
  values: Readonly<Record<string, string | boolean | undefined>>,
): Attributes {
  const family: Family | undefined = definition.parts[part]?.family;
  const result: Attributes = { "data-livery": partName(definition, part) };
  if (family) result["data-family"] = family;
  for (const [key, value] of Object.entries(values)) {
    result[`data-${hyphenate(key)}`] = valueAttribute(value);
  }
  return result;
}
