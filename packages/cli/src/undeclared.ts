// Finds what a release has taken away and nobody has written down. The specification is data, so the
// old one and the new one can be compared. What to do instead stands nowhere: the places are listed.
import type { ComponentDefinition, PropDefinition } from "@openlinkos/livery-spec";
import type { Decide, Declared, Kind } from "./declared.ts";

/** What is read of the specification of one version. */
export interface Names {
  readonly components: Readonly<Record<string, ComponentDefinition>>;
  readonly tokens: Readonly<Record<string, unknown>>;
  readonly icons: Readonly<Record<string, unknown>>;
}

type Props = Readonly<Record<string, PropDefinition>>;

const how = "It is gone, and the changelog does not say what to write instead.";
export const kebab = (name: string) => name.replace(/(?<=[a-z\d])(?=[A-Z])/g, "-").toLowerCase();
const fieldsOf = (prop: PropDefinition | undefined): Props | undefined =>
  prop && "fields" in prop ? (prop.fields as Props) : undefined;

export function undeclared(
  old: Names,
  now: Names,
  declared: readonly Declared[],
): readonly Decide[] {
  /** The names that something has had, the last of them, and whether anybody has spoken of it. */
  const follow = (kind: Kind, name: string, component?: ReadonlySet<string>) => {
    const names = new Set([name]);
    let to = name;
    let isSaid = false;
    for (const entry of declared) {
      if (component && !component.has((entry.in ?? "").split(".")[0] ?? "")) continue;
      if ("rename" in entry && entry.rename === kind && entry.from === to) {
        to = entry.to;
        names.add(to);
        isSaid = true;
      }
      if ("decide" in entry && entry.decide === kind && entry.name === to) isSaid = true;
    }
    return { to, isSaid, names };
  };
  const found: Decide[] = [];
  const isGone = (decide: Kind, name: string, within?: string) =>
    found.push({ decide, ...(within && { in: within }), name, what: how });

  const compare = (before: Props, after: Props, way: string, component: ReadonlySet<string>) => {
    for (const [name, prop] of Object.entries(before)) {
      const { to, isSaid } = follow("prop", name, component);
      const other = after[to];
      if (!other) {
        if (!isSaid) isGone("prop", name, way);
        continue;
      }
      if (prop.type === "enum" && other.type === "enum") {
        for (const word of Object.keys(prop.values)) {
          const value = follow("value", word, component);
          if (!(value.to in other.values) && !value.isSaid) isGone("value", word, `${way}.${to}`);
        }
      }
      const [fields, others] = [fieldsOf(prop), fieldsOf(other)];
      if (fields && others) compare(fields, others, `${way}.${to}`, component);
    }
  };

  const partsOf = ({ components }: Names) =>
    Object.entries(components).flatMap(([name, { parts }]) =>
      Object.keys(parts).map((part) => (part === "root" ? kebab(name) : `${kebab(name)}.${part}`)),
    );
  for (const [name, before] of Object.entries(old.components)) {
    const { to, isSaid, names } = follow("component", name);
    const after = now.components[to];
    if (after) compare(before.props, after.props, to, names);
    else if (!isSaid) isGone("component", name);
  }
  const lists: readonly (readonly [Kind, readonly string[], readonly string[]])[] = [
    ["part", partsOf(old), partsOf(now)],
    ["token", Object.keys(old.tokens), Object.keys(now.tokens)],
    ["icon", Object.keys(old.icons), Object.keys(now.icons)],
  ];
  for (const [kind, before, after] of lists) {
    const there = new Set(after);
    for (const name of before) {
      const { to, isSaid } = follow(kind, name);
      if (!isSaid && !there.has(to)) isGone(kind, name);
    }
  }
  return found;
}
