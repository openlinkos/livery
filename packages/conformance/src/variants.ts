import {
  type ComponentDefinition,
  type Condition,
  defaultOf,
  type PropDefinition,
  statesOf,
  type When,
} from "@openlinkos/livery-spec";
import type { AnyProps } from "./mount.ts";
import type { ComponentSuite, Scenario } from "./suite.ts";

/** One way to use the component that the general checks look at. */
export interface Variant extends Scenario {
  readonly name: string;
  readonly props: AnyProps;
  /** The parts and states that only this scenario brings about. */
  readonly reaches: readonly string[];
  /** Those that are not there in it. */
  readonly lacks: readonly string[];
}

/** Whether a project gave a value: an empty text or list counts as nothing. */
function given(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0;
  return value !== undefined && value !== null && value !== false && value !== "";
}

/** What a prop is, with the default of the definition when it is left out. */
export function chosen(definition: ComponentDefinition, props: AnyProps, name: string): unknown {
  return props[name] === undefined ? defaultOf(definition.props[name]) : props[name];
}

/** Whether something is there with these props, or undefined when props do not decide it. */
export function holds(
  definition: ComponentDefinition,
  props: AnyProps,
  when: When | undefined,
): boolean | undefined {
  if (when === undefined) return true;
  if (typeof when === "string") return undefined;
  return conditions(when).some((condition) =>
    Object.entries(condition).every(([name, wanted]) => {
      const value = chosen(definition, props, name);
      return typeof wanted === "boolean" ? given(value) === wanted : value === wanted;
    }),
  );
}

function conditions(when: Exclude<When, string>): readonly Condition[] {
  return Array.isArray(when) ? when : [when as Condition];
}

function example(
  suite: ComponentSuite,
  base: AnyProps,
  name: string,
  prop: PropDefinition | undefined,
): unknown {
  const own = suite.samples?.[name] ?? base[name];
  if (given(own)) return own;
  switch (prop?.type) {
    case "boolean":
      return true;
    case "text":
    case "node":
    case "string":
      return "Example";
    case "strings":
      return ["Example"];
    case "number":
      return 1;
    case "icon":
      return "search";
    case "event":
      return () => {};
    default:
      throw new Error(`${suite.definition.name}: the suite needs a sample for "${name}"`);
  }
}

function propsFor(suite: ComponentSuite, base: AnyProps, condition: Condition): AnyProps {
  return Object.fromEntries(
    Object.entries(condition).map(([name, wanted]) => {
      if (typeof wanted !== "boolean") return [name, wanted];
      const prop = suite.definition.props[name];
      if (wanted) return [name, example(suite, base, name, prop)];
      return [name, prop?.type === "boolean" ? false : undefined];
    }),
  );
}

/** What the entries of a component are called, when it can say that there are none. */
const lists = ["rows", "items", "lines", "series", "points"];

/**
 * Every way to use a component that its definition speaks of: each word of each choice, each
 * condition of a part or a state, and what the suite says how to reach.
 */
export function variants(suite: ComponentSuite, base: AnyProps): readonly Variant[] {
  const { definition, reach = {}, without = {} } = suite;
  const found = new Map<string, Variant>();
  const add = (
    name: string,
    props: AnyProps,
    scenario: Scenario = {},
    { reaches = [], lacks = [] }: { reaches?: readonly string[]; lacks?: readonly string[] } = {},
  ) => {
    if (!found.has(name)) {
      found.set(name, { ...scenario, name, props: { ...base, ...props }, reaches, lacks });
    }
  };

  add("nothing else", {});
  for (const [name, prop] of Object.entries(definition.props)) {
    if (prop.type !== "enum") continue;
    // Without words for it, a status is a mistake.
    const words = name === "status" && definition.props.statusLabel;
    const label = words ? { statusLabel: example(suite, base, "statusLabel", words) } : {};
    for (const value of Object.keys(prop.values)) {
      add(`${name}="${value}"`, { ...label, [name]: value });
    }
  }
  for (const { when } of [
    ...Object.values(definition.parts),
    ...statesOf(definition).map(([, state]) => state),
  ]) {
    if (when === undefined || typeof when === "string") continue;
    for (const condition of conditions(when)) {
      add(JSON.stringify(condition), propsFor(suite, base, condition));
    }
  }
  // Something to do often brings a button for it: `onRemove`, `onRetry`, `onLoadMore`. The others only
  // tell that something has changed.
  for (const [name, prop] of Object.entries(definition.props)) {
    if (prop.type !== "event" || /(Change|Commit)$/.test(name)) continue;
    // There is something to repeat only after an error.
    const { error } = definition.props;
    const failed =
      name === "onRetry" && error ? { error: example(suite, base, "error", error) } : {};
    add(name, { ...failed, [name]: example(suite, base, name, prop) });
  }
  // Without entries, what is said about them stands alone, and often in another place.
  const list = lists.find((name) => name in definition.props);
  for (const name of list && "empty" in definition.props ? ["error", "busy"] : []) {
    const prop = definition.props[name];
    if (!list || !prop) continue;
    add(`${name} and no entries`, { [list]: [], [name]: example(suite, base, name, prop) });
  }
  for (const [name, scenario] of Object.entries(reach)) {
    add(name, scenario.props ?? {}, scenario, { reaches: [name] });
  }
  for (const scenario of new Set(Object.values(without))) {
    const lacks = Object.keys(without).filter((name) => without[name] === scenario);
    add(`without ${lacks.join(", ")}`, scenario.props ?? {}, scenario, { lacks });
  }
  return [...found.values()];
}

const longText =
  "Wiederherstellungsschlüsselverwaltung db-primary-eu-central-1a.internal.example.com 数据库主节点的备份与恢复策略配置";

/** The same props with long words, a long name without spaces, and Chinese. */
export function withLongText(suite: ComponentSuite, base: AnyProps, props: AnyProps): AnyProps {
  const lengthen = (
    definitions: Readonly<Record<string, PropDefinition>>,
    values: AnyProps,
  ): AnyProps =>
    Object.fromEntries(
      Object.entries(values).map(([name, value]) => {
        const prop = definitions[name];
        const words =
          prop?.type === "text" ||
          (typeof value === "string" && (prop?.type === "node" || name === "children"));
        if (words && given(value)) return [name, longText];
        if (prop?.type === "items" && Array.isArray(value)) {
          return [name, value.map((entry: AnyProps) => lengthen(prop.fields, entry))];
        }
        return [name, value];
      }),
    );
  const everything = Object.fromEntries(
    Object.entries(suite.definition.props)
      .filter(([, prop]) => prop.type === "text" || prop.type === "node")
      .map(([name, prop]) => [name, example(suite, base, name, prop)]),
  );
  return lengthen(suite.definition.props, { ...everything, ...props });
}
