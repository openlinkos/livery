import { existsSync, readdirSync, readFileSync } from "node:fs";
import {
  button,
  type ComponentDefinition,
  type Condition,
  catalogue,
  components,
  constants,
  families,
  hyphenate,
  iconNames,
  type PropDefinition,
  partSelector,
  roleProperties,
  rootAttributes,
  specVersion,
  statesOf,
  stateWords,
  type TokenRole,
  tokenRoles,
  vocabulary,
  type When,
} from "@openlinkos/livery-spec";
import { describe, expect, test } from "vitest";

const file = (path: string) => new URL(`../${path}`, import.meta.url);
const definitions = Object.entries(components) as [string, ComponentDefinition][];
const values = <Value>(record: Readonly<Record<string, Value>>) => Object.entries(record);

/** The names in a condition, with what is wanted of each. */
function wanted(when: When | undefined): [string, string | number | boolean][] {
  if (when === undefined || typeof when === "string") return [];
  return ([when].flat() as Condition[]).flatMap(values);
}

/** All props, those of entries and records too. */
function allProps(props: Readonly<Record<string, PropDefinition>>): [string, PropDefinition][] {
  return values(props).flatMap(([name, prop]) => [
    [name, prop] as [string, PropDefinition],
    ...("fields" in prop ? allProps(prop.fields) : []),
  ]);
}

/** The names in "One name for one thing" in docs/spec/conventions.md. */
const words = ["text", "node"];
const kindsOf: Readonly<Record<string, readonly string[]>> = {
  children: ["node", "string", "typed"],
  label: ["text"],
  title: words,
  description: words,
  help: words,
  error: words,
  items: ["items", "typed"],
  group: ["text"],
  keywords: ["strings"],
  empty: ["node"],
  actions: ["node"],
  trigger: ["node"],
  icon: ["icon"],
  shortcut: ["string"],
  search: ["string"],
  open: ["boolean"],
  status: ["enum"],
  count: ["number"],
  unit: ["text"],
  measure: ["enum"],
  at: ["string"],
  start: ["string"],
  end: ["string"],
  href: ["string"],
  disabled: ["boolean"],
  readOnly: ["boolean"],
  required: ["boolean"],
  busy: ["boolean"],
  stale: ["boolean"],
  name: ["string", "icon"],
  autoComplete: ["string"],
  placeholder: ["text"],
};

describe.each(definitions)("%s", (name, definition) => {
  const { props, parts, ref } = definition;
  const states = statesOf(definition);

  test("is called the same everywhere, and is in the catalogue", () => {
    expect(definition.name).toBe(name);
    expect(existsSync(file(`src/components/${hyphenate(name)}/definition.ts`))).toBe(true);
    expect(catalogue).toHaveProperty(name);
  });

  test("speaks only of props and parts that it has", () => {
    for (const { when } of [...Object.values(parts), ...states.map(([, state]) => state)]) {
      for (const [prop, value] of wanted(when)) {
        const found = props[prop];
        expect(props, prop).toHaveProperty(prop);
        if (typeof value === "string") {
          const words = found?.type === "enum" ? Object.keys(found.values) : iconNames;
          expect(words, prop).toContain(value);
        }
        if (typeof value === "number") expect(found?.type, prop).toBe("number");
      }
    }
    for (const [part, { in: container, family }] of values(parts)) {
      if (container && container !== "document") expect(parts, part).toHaveProperty(container);
      if (family) expect(families).toHaveProperty(family);
    }
    for (const [part, { when }] of [...values(parts), ...states]) {
      // It goes on after "when" or "is there when", in the docs and in what the checks say.
      if (typeof when === "string") expect(when, part).toMatch(/^[a-z`].*[^.]$/);
    }
    for (const [state, { on, shownBy }] of states) {
      expect(parts, state).toHaveProperty(on);
      // The name of a part, or a sentence for people.
      if (shownBy && !Object.hasOwn(parts, shownBy))
        expect(shownBy, state).toMatch(/^[A-Z`].* .*\.$/);
    }
    for (const [part, { mayHide, unseen }] of values(parts)) {
      if (mayHide) expect(mayHide, part).toMatch(/^[a-z`].* .*[^.]$/);
      expect(mayHide && unseen, `"${part}" is never seen, so it does not hide`).toBeFalsy();
    }
    for (const [prop, found] of allProps(props)) {
      if (found.type === "enum" && found.alike) expect(found.alike, prop).toMatch(/ .*[^ ]$/);
    }
    const { leftToRight } = definition;
    for (const [prop, word] of Object.entries(leftToRight === true ? {} : (leftToRight ?? {}))) {
      const found = props[prop];
      expect(found?.type === "enum" && Object.hasOwn(found.values, String(word)), prop).toBe(true);
    }
    const places = states.map(([state, { on }]) => `${on}.${state}`);
    expect(new Set(places).size, "a state stands once on a part").toBe(places.length);
    for (const [variable, { on }] of values(definition.variables ?? {})) {
      for (const part of [on].flat()) expect(parts, variable).toHaveProperty(part);
    }
    for (const [, prop] of values(props)) {
      if (prop.type === "items") expect(parts[prop.part]?.many, prop.part).toBeTruthy();
    }
    if ("part" in ref) expect(parts).toHaveProperty(ref.part);
    else for (const other of ref.contains) expect(components).toHaveProperty(other);
  });

  test("uses the shared words, with their meaning", () => {
    for (const [state] of states) expect(stateWords).toHaveProperty(state);
    for (const { choices = {} } of Object.values(parts)) {
      for (const [choice, words] of values(choices)) {
        const shared = vocabulary[choice as keyof typeof vocabulary]?.values;
        if (shared)
          expect(Object.keys(shared), choice).toEqual(expect.arrayContaining(Object.keys(words)));
      }
    }
    for (const [prop, found] of allProps(props)) {
      if (found.type !== "enum") continue;
      if (found.default) expect(found.values).toHaveProperty(found.default);
      if (Object.hasOwn(vocabulary, prop)) {
        const shared = vocabulary[prop as keyof typeof vocabulary].values;
        expect(shared, prop).toMatchObject(found.values);
      }
    }
  });

  test("names its props the way all components do", () => {
    const banned =
      /^(size|variant|color|tone|className|style|as|asChild|render|onClick|onChange|is[A-Z].*|has[A-Z].*|default[A-Z].*Value|loading|placement|time|date|onSearch|onSelect)$/;
    for (const [prop, found] of allProps(props)) {
      expect(prop).not.toMatch(banned);
      expect(/^on[A-Z]/.test(prop), `"${prop}" is an event only if it is called on…`).toBe(
        found.type === "event",
      );
      if (!("controlled" in found)) continue;
      // `value`, `defaultValue` and `onValueChange` come together.
      const capital = `${prop[0]?.toUpperCase()}${prop.slice(1)}`;
      expect(props).toHaveProperty(`default${capital}`);
      expect(props[`on${capital}Change`]?.type).toBe("event");
    }
  });

  test("gives a name the kind that it has everywhere", () => {
    for (const [prop, { type }] of allProps(props)) {
      const kinds = kindsOf[prop];
      if (kinds) expect(kinds, prop).toContain(type);
    }
    for (const [prop, found] of allProps(props)) {
      if (found.type === "items") {
        expect(found.fields.id, `an entry of ${prop} has an id`).toMatchObject({
          type: "string",
          required: true,
        });
      }
    }
  });

  test("shows the states of the family that a part belongs to", () => {
    for (const [part, { family, in: container }] of values(parts)) {
      if (!family) continue;
      const own = states.filter(([, { on }]) => on === part).map(([state]) => state);
      const entry = values(props).flatMap(([, prop]) =>
        prop.type === "items" && prop.part === part ? Object.keys(prop.fields) : [],
      );
      const shown = [...own, ...entry];
      // What is not in the page yet cannot be opened when the component is disabled.
      if (family === "field" && container !== "document") expect(shown, part).toContain("disabled");
      if (family === "option") {
        const marks = ["selected", "highlighted", "current"].filter((one) => shown.includes(one));
        expect(marks, `what marks "${part}" among the others`).not.toEqual([]);
      }
    }
  });

  test("has words in both languages, with the same blanks", () => {
    for (const { en, "zh-CN": zh } of Object.values(definition.messages ?? {})) {
      const blanks = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(String).sort();
      expect(blanks(zh)).toEqual(blanks(en));
      expect(zh).not.toBe("");
    }
  });
});

test("every folder of a component is known", () => {
  const folders = readdirSync(file("src/components"));
  expect(folders.sort()).toEqual(definitions.map(([name]) => hyphenate(name)).sort());
});

test("token roles refer to roles that exist", () => {
  for (const [role, { contrast = [] }] of values<TokenRole>(tokenRoles)) {
    for (const { against } of contrast) {
      for (const other of against) expect(tokenRoles, role).toHaveProperty([other]);
    }
  }
  expect(roleProperties("text.body")).toContain("--lv-text-body-font-size");
  expect(roleProperties("color.status.danger.on-fill")).toEqual([
    "--lv-color-status-danger-on-fill",
  ]);
});

test("dist has the same specification as data, and the documents", () => {
  const read = (path: string) => readFileSync(file(`dist/${path}`), "utf8");
  const written = JSON.parse(read("spec.json"));
  expect(written).toMatchObject(
    JSON.parse(JSON.stringify({ version: specVersion, components, constants, tokens: tokenRoles })),
  );
  expect(Object.keys(written.icons)).toEqual(iconNames);
  expect(JSON.parse(read("manifest.schema.json")).title).toBe("Manifest of a Livery style");
  for (const [name] of definitions) {
    expect(read(`docs/components/${hyphenate(name)}.md`)).toContain(`# ${name}`);
  }
});

test("an interface shows in the DOM as data attributes", () => {
  expect(partSelector(button, "root")).toBe('[data-livery="button"]');
  expect(partSelector(button, "label")).toBe('[data-livery="button.label"]');
  const attributes = rootAttributes(button, {
    intent: "danger",
    emphasis: "normal",
    disabled: false,
    busy: true,
    open: false,
  });
  expect(attributes).toEqual({
    "data-livery": "button",
    "data-intent": "danger",
    "data-emphasis": "normal",
    "data-disabled": undefined,
    "data-busy": "",
    "data-open": undefined,
  });
});
