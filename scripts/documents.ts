// Fills in the parts of the documentation that repeat the data of the specification:
//
//   <!-- generated: props Button -->
//   …
//   <!-- /generated -->
//
// What stands between the two lines is replaced.
import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { rules } from "../packages/cli/src/check.ts";
import {
  designHeadings,
  styleExports,
  styleFiles,
} from "../packages/conformance/src/style-package.ts";
import * as spec from "../packages/spec/src/index.ts";
import { layoutProblemKinds } from "../packages/spec/src/layout.ts";

const heading = (name: string) => name.replace(/^./, (letter) => letter.toUpperCase());
const code = (text: string) => `\`${text}\``;
const cell = (text: string) => text.replaceAll("|", "\\|").replaceAll("\n", " ");

function table(head: readonly string[], rows: readonly (readonly string[])[]): string {
  const row = (cells: readonly string[]) => `| ${cells.map(cell).join(" | ")} |`;
  return [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");
}

function componentNamed(name: string): spec.ComponentDefinition {
  const definition = (spec.components as Record<string, spec.ComponentDefinition>)[name];
  if (!definition) throw new Error(`no component is named "${name}"`);
  return definition;
}

function typeOf(prop: spec.PropDefinition): string {
  switch (prop.type) {
    case "enum":
      return Object.keys(prop.values)
        .map((value) => code(`"${value}"`))
        .join(" | ");
    case "node":
      return "content";
    case "text":
      return "text";
    case "string":
    case "number":
      return prop.nullable ? `${prop.type} or ${code("null")}` : prop.type;
    case "strings":
      return "list of strings";
    case "icon":
      return "[icon name](../spec/conventions.md#icons)";
    case "event":
      return code(
        `(${prop.gives ? `value: ${typescriptOf(prop.gives)}` : ""}) => void${prop.awaited ? " | Promise" : ""}`,
      );
    case "items":
      return `list of entries, see below`;
    case "record":
      return `${code("{ … }")}, see below`;
    case "typed":
      return code(prop.typescript);
    default:
      return prop.type;
  }
}

function typescriptOf(gives: NonNullable<spec.EventProp["gives"]>): string {
  if (typeof gives === "object") return gives.typescript;
  return gives === "strings" ? "readonly string[]" : gives.replace(" or ", " | ");
}

function defaultText(prop: spec.PropDefinition): string {
  if (prop.required) return "**required**";
  const preset = spec.defaultOf(prop);
  if (preset === undefined) return "";
  return code(preset === false ? "false" : `"${preset}"`);
}

function meaning(prop: spec.PropDefinition): string {
  if (prop.type !== "enum") return prop.description;
  const words = Object.entries(prop.values).map(([value, text]) => `${code(value)}: ${text}`);
  return [prop.description, ...words].join("<br>");
}

function propTable(props: Readonly<Record<string, spec.PropDefinition>>, title: string): string[] {
  const rows = Object.entries(props).map(([name, prop]) => [
    code(name),
    typeOf(prop),
    defaultText(prop),
    meaning(prop),
  ]);
  const nested = Object.entries(props).flatMap(([name, prop]) =>
    prop.type === "items" || prop.type === "record"
      ? propTable(
          prop.fields,
          prop.type === "items" ? `Each entry of ${code(name)}:` : `${code(name)} is made of:`,
        )
      : [],
  );
  return [title, table(["Prop", "Type", "Default", "Meaning"], rows), ...nested].filter(Boolean);
}

function whenText(when: spec.When | undefined): string {
  if (when === undefined) return "always";
  if (typeof when === "string") return when;
  const sets = (Array.isArray(when) ? when : [when]) as readonly spec.Condition[];
  const written = sets.map((set) =>
    Object.entries(set)
      .map(([prop, value]) =>
        typeof value === "boolean"
          ? `${value ? "" : "no "}${code(prop)}`
          : code(typeof value === "string" ? `${prop}="${value}"` : `${prop}={${value}}`),
      )
      .join(" and "),
  );
  return written.length > 4 ? "see the definition" : written.join(", or ");
}

/** The interface as a project sees it. */
function props(name: string): string {
  const definition = componentNamed(name);
  const { ref } = definition;
  const place =
    "contains" in ref
      ? `the root of the ${ref.contains.map(code).join(" or ")} in it`
      : ref.part === "root"
        ? "the root"
        : `the part ${code(ref.part)}`;
  return [
    ...propTable(definition.props, ""),
    `${code("ref")} gives ${place}, an ${code(ref.element)}.`,
    ...Object.entries(definition.functions ?? {}).map(
      ([fn, { description, typescript }]) => `${code(`${fn}: ${typescript}`)}: ${description}`,
    ),
  ].join("\n\n");
}

/** How a person gets to see a state: by the look of its part, by another part, or by the content. */
function seenHow(definition: spec.ComponentDefinition, state: string, by: string | undefined) {
  if (by === undefined) return spec.stateWords[state as spec.StateWord].seen;
  return by in definition.parts ? `by ${code(by)}` : by;
}

/** The interface as a style sees it. */
/**
 * What the base draws with `::before` and `::after`, and why, from the comment above the rule. A
 * style that draws a bar of its own has to know of the one that is there.
 */
function drawnBeside(name: string): readonly (readonly string[])[] {
  const file = `packages/livery/css/components/${spec.hyphenate(name).replace(/^-/, "")}.css`;
  const css = existsSync(file) ? readFileSync(file, "utf8") : "";
  const drawn = new Map<string, string>();
  for (const [, selector = "", pseudo = ""] of css.matchAll(
    /^ *(\[data-livery[^{};/]*?)(::before|::after) \{$/gm,
  )) {
    const whole = `${selector}${pseudo}`;
    if (drawn.has(whole)) continue;
    const before = css.slice(0, css.indexOf(whole)).trimEnd();
    const why = before.endsWith("*/") && before.slice(before.lastIndexOf("/*") + 2, -2).trim();
    if (!why) throw new Error(`${file}: say in a comment above what ${whole} draws`);
    drawn.set(whole, why.replaceAll(/\s*\n\s*\*?\s*/g, " ").replace(/^\* /, ""));
  }
  return [...drawn].map(([selector, why]) => [code(selector), why]);
}

function forStyles(name: string): string {
  const definition = componentNamed(name);
  const drawn = drawnBeside(name);
  const interactive = { focus: "keyboard and pointer", pointer: "pointer", inline: "in a line" };
  const parts = Object.entries(definition.parts).map(([part, value]) => [
    code(part),
    code(spec.partSelector(definition, part)),
    part === "root" ? "" : code(value.in ?? "root"),
    whenText(value.when) + (value.many ? ", one for each entry" : ""),
    [
      value.description,
      value.mayHide ? `Not seen when ${value.mayHide}.` : "",
      value.unseen ? "Nobody sees it." : "",
      value.edge ? "Its edge can be seen." : "",
      value.family ? `Family ${code(value.family)}.` : "",
      value.interactive ? `Acts by ${interactive[value.interactive]}.` : "",
    ]
      .filter(Boolean)
      .join(" "),
  ]);
  const choices = [
    ...Object.entries(definition.props).flatMap(([prop, value]) =>
      value.type === "enum" ? [["root", prop, value.values, value.alike] as const] : [],
    ),
    ...Object.values(definition.props).flatMap((value) =>
      value.type === "items"
        ? Object.entries(value.fields).flatMap(([field, inner]) =>
            inner.type === "enum" ? [[value.part, field, inner.values] as const] : [],
          )
        : [],
    ),
    ...Object.entries(definition.parts).flatMap(([part, { choices = {} }]) =>
      Object.entries(choices).map(([choice, words]) => [part, choice, words] as const),
    ),
  ].map(([part, prop, words, alike]) => [
    code(part),
    Object.keys(words)
      .map((word) => code(`[data-${spec.hyphenate(prop)}="${word}"]`))
      .join(" ") + (alike ? `. They may look alike: ${alike}` : ""),
  ]);
  const states = spec
    .statesOf(definition)
    .map(([state, value]) => [
      code(value.on),
      code(`[data-${state}]`),
      whenText(value.when),
      value.description,
      seenHow(definition, state, value.shownBy),
    ]);
  const variables = Object.entries(definition.variables ?? {}).map(([variable, value]) => [
    [value.on].flat().map(code).join(", "),
    code(spec.variableName(variable)),
    value.description,
  ]);
  const moves = movementsForStyles(name);
  const messages = Object.entries(definition.messages ?? {}).map(([key, value]) => [
    code(`${name}.${key}`),
    value.en,
    value["zh-CN"],
    value.description,
  ]);
  return [
    table(["Part", "Selector", "Inside", "There when", "What it is"], parts),
    ...(drawn.length > 0 ? [table(["Drawn by the base", "What it is"], drawn)] : []),
    ...(choices.length > 0 ? [table(["On", "Choice"], choices)] : []),
    ...(states.length > 0 ? [table(["On", "State", "Holds when", "Meaning", "Seen"], states)] : []),
    ...(variables.length > 0 ? [table(["On", "Value", "What it says"], variables)] : []),
    ...(moves ? [moves] : []),
    ...(messages.length > 0 ? [table(["Message", "English", "Chinese", "Where"], messages)] : []),
  ].join("\n\n");
}

function vocabulary(): string {
  return Object.entries(spec.vocabulary)
    .map(([name, { question, why, values }]) =>
      [
        `#### ${code(name)}`,
        `${question} ${why}`,
        table(
          ["Word", "Meaning"],
          Object.entries(values).map(([word, meaning]) => [code(word), meaning]),
        ),
      ].join("\n\n"),
    )
    .join("\n\n");
}

const states = () =>
  table(
    ["State", "Meaning", "Seen"],
    Object.entries(spec.stateWords).map(([word, { means, seen }]) => [code(word), means, seen]),
  );

const sights = () =>
  table(
    ["Seen", "What it asks of a style"],
    Object.entries(spec.sights).map(([word, meaning]) => [word, meaning]),
  );

const ownWidth = () =>
  Object.values(spec.components as Readonly<Record<string, spec.ComponentDefinition>>)
    .flatMap(({ name, ownWidth }) => (ownWidth ? [code(name)] : []))
    .join(", ")
    .concat(".");

const families = () =>
  table(
    ["Family", "What it is", "States it can show"],
    Object.entries(spec.families).map(([name, { use, states }]) => [
      code(name),
      use,
      states.map(code).join(", "),
    ]),
  );

function icons(): string {
  const all = Object.entries(spec.icons) as [string, (typeof spec.icons)[spec.IconName]][];
  return ["action", "direction", "state", "object"]
    .map((group) =>
      [
        `**${heading(group)}**`,
        all
          .filter(([, icon]) => icon.group === group)
          .map(([name, icon]) => {
            const others = spec.otherWordsFor(name as spec.IconName);
            const not = others.length > 0 ? ` Elsewhere: ${others.join(", ")}.` : "";
            return `- ${code(name)}: ${icon.use}${not}`;
          })
          .join("\n"),
      ].join("\n\n"),
    )
    .join("\n\n");
}

/** The roles whose names start with one of the prefixes. */
function tokens(...prefixes: string[]): string {
  const roles = (Object.entries(spec.tokenRoles) as [string, spec.TokenRole][]).filter(([name]) =>
    prefixes.some((prefix) => name.startsWith(prefix)),
  );
  if (roles.length === 0) throw new Error(`no role starts with ${prefixes.join(" or ")}`);
  return table(
    ["Role", "For", "Never for", "Has to meet"],
    roles.map(([name, role]) => [code(name), role.use, role.never, requirements(role)]),
  );
}

function requirements(role: spec.TokenRole): string {
  const unit = { duration: "ms", number: "" }[role.type as string] ?? "px";
  return [
    ...(role.contrast ?? []).map(({ against, min }) => `${min}:1 on ${groundNames(against)}`),
    role.min === undefined ? "" : `at least ${role.min}${unit}`,
    role.max === undefined ? "" : `at most ${role.max}${unit}`,
    role.minLineHeight === undefined ? "" : `line height at least ${role.minLineHeight}`,
    role.density ? "follows the density" : "",
    role.optional ? "may be left to the base" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

function groundNames(roles: readonly string[]): string {
  const surfaces = ["page", "panel", "sunken", "overlay", "control"].map(
    (n) => `color.surface.${n}`,
  );
  const all = surfaces.every((role) => roles.includes(role));
  const rest = all ? roles.filter((role) => !surfaces.includes(role)) : roles;
  return [...(all ? ["every surface but the inverse"] : []), ...rest.map(code)].join(", ");
}

function constants(): string {
  const { layers, breakpoints, target } = spec.constants;
  return [
    table(
      ["Layer", "z-index", "What is on it"],
      Object.entries(layers).map(([name, { value, use }]) => [
        code(`--lv-layer-${name}`),
        String(value),
        use,
      ]),
    ),
    table(
      ["Breakpoint", "Width", "What changes"],
      Object.entries(breakpoints).map(([name, { value, use }]) => [code(name), value, use]),
    ),
    `Smallest target: ${target} by ${target} CSS pixels.`,
  ].join("\n\n");
}

const source = "packages/livery/src/";

/** The components that a file imports, also through files that several components share. */
function importedBy(file: string, seen = new Set<string>()): readonly string[] {
  if (seen.has(file) || !existsSync(file)) return [];
  seen.add(file);
  return [...readFileSync(file, "utf8").matchAll(/from "(\.[^"]+)"/g)].flatMap(([, path = ""]) => {
    const target = join(dirname(file), path);
    const component = /^components\/[^/]+\/([A-Z]\w+)\.tsx$/.exec(target.slice(source.length))?.[1];
    if (component && component in spec.components) return [component];
    return target.startsWith(`${source}foundation/`) ? [] : importedBy(target, seen);
  });
}

function contains(name: string): string {
  const files = globSync(`${source}components/${spec.hyphenate(name)}/*.ts*`);
  const found = new Set(files.flatMap((file) => importedBy(file)));
  found.delete(name);
  return [...found].sort().join(", ");
}

function catalogue(group: string): string {
  const entries = Object.entries(spec.catalogue) as [string, spec.CatalogueEntry][];
  return table(
    ["Component", "What it is for", "Built on", "Contains", "Decided"],
    entries
      .filter(([, entry]) => entry.group === group)
      .map(([name, entry]) => [
        name,
        componentNamed(name).summary,
        entry.library,
        contains(name),
        entry.note ?? "",
      ]),
  );
}

const listed = (head: string, entries: Readonly<Record<string, string>>, what = "What it is") =>
  table(
    [head, what],
    Object.entries(entries).map(([name, text]) => [code(name), text]),
  );

const styleFilesAndExports = () =>
  [listed("File", styleFiles), listed("Export", styleExports)].join("\n\n");

type Movement = Readonly<Partial<Record<spec.Moment, readonly string[]>> & { note?: string }>;
const movementsOf = (name: string): Movement =>
  (spec.movements as Readonly<Record<string, Movement>>)[name] ?? {};
const momentNames = Object.keys(spec.moments) as spec.Moment[];
/** `children` is no part: whatever a project puts there. */
const placeName = (part: string) => (part === "children" ? "what is in it" : code(part));

/** Every component of a group with its moments, so that one sees what is left out. */
function movements(group: string): string {
  const columns: Readonly<Record<string, readonly spec.Moment[]>> = {
    "Comes and goes": ["enter", "follow", "arrive", "exit", "open"],
    "Has another place or value": ["reorder", "resize", "select", "change", "count"],
    "Answers a person": ["hover", "press", "focus", "success", "failure"],
    "Says how it is": ["load", "live", "stale", "attention"],
  };
  const left = momentNames.filter((moment) => !Object.values(columns).flat().includes(moment));
  if (left.length > 0) throw new Error(`the table has no column for ${left.join(", ")}`);
  const names = Object.entries(spec.catalogue as Record<string, spec.CatalogueEntry>)
    .filter(([, entry]) => entry.group === group)
    .map(([name]) => name);
  return table(
    ["Component", ...Object.keys(columns), "Beside that"],
    names.map((name) => {
      const own = movementsOf(name);
      return [
        `[${name}](../components/${spec.hyphenate(name)}.md)`,
        ...Object.values(columns).map((some) =>
          some
            .flatMap((moment) => {
              const parts = own[moment] ?? [];
              return parts.length > 0 ? [`${moment}: ${parts.map(placeName).join(", ")}`] : [];
            })
            .join("; "),
        ),
        own.note ?? "",
      ];
    }),
  );
}

function movementsForStyles(name: string): string {
  const own = movementsOf(name);
  const rows = momentNames.flatMap((moment) => {
    const parts = own[moment] ?? [];
    return parts.length > 0
      ? [
          [
            `[${moment}](../spec/motion.md#moments)`,
            parts.map(placeName).join(", "),
            spec.moments[moment].sign,
          ],
        ]
      : [];
  });
  return [
    ...(rows.length > 0
      ? [table(["Moment", "Parts that move", "What a style selects on"], rows)]
      : []),
    ...(own.note ? [`Movement: ${own.note}`] : []),
  ].join("\n\n");
}

const moments = () =>
  table(
    ["Moment", "When", "In the DOM"],
    Object.entries(spec.moments).map(([name, { description, sign }]) => [
      code(name),
      description,
      sign,
    ]),
  );

const motionVariables = () =>
  table(
    ["Property", "What it says"],
    Object.entries(spec.motionVariables).map(([name, text]) => [
      code(spec.variableName(name)),
      text,
    ]),
  );

const motionLimits = () =>
  table(
    ["Limit", "At most"],
    Object.entries(spec.motionLimits).map(([name, value]) => [code(name), String(value)]),
  );

/** What a style asks of a project, from its manifest: the list that `livery switch` compares. */
function asks(style: string): string {
  const manifest = JSON.parse(readFileSync(`styles/${style}/manifest.json`, "utf8"));
  return ((manifest as spec.StyleManifest).asks ?? [])
    .map(({ what, why }, index) => `${index + 1}. **${what}** ${why}`)
    .join("\n");
}

const blocks: Readonly<Record<string, (...args: string[]) => string>> = {
  asks,
  props,
  "for-styles": forStyles,
  vocabulary,
  states,
  sights,
  "own-width": ownWidth,
  families,
  icons,
  tokens,
  constants,
  catalogue,
  moments,
  movements,
  "motion-variables": motionVariables,
  "motion-limits": motionLimits,
  "motion-settings": () => listed("`motion`", spec.motionSettings, "What moves"),
  "style-files": styleFilesAndExports,
  "layout-problems": () => listed("Problem", layoutProblemKinds),
  "check-rules": () => listed("Rule", rules, "What it says"),
  "design-headings": () =>
    table(
      ["Heading", "What it answers"],
      Object.entries(designHeadings).map(([heading, text]) => [heading, text]),
    ),
};

export function documentBlocks(root: string): { file: string; content: string }[] {
  for (const name of Object.keys(spec.components)) {
    const file = `docs/components/${spec.hyphenate(name)}.md`;
    if (!existsSync(root + file)) throw new Error(`${name} has no page: ${file} is missing`);
  }
  const files = "{docs/{components,spec,contributing}/*,styles/*/README}.md";
  return globSync(files, { cwd: root }).map((path) => {
    const file = root + path;
    const content = readFileSync(file, "utf8").replaceAll(
      /(<!-- generated: ([\w-]+)([^>]*?) -->\n)(.*?)(<!-- \/generated -->)/gs,
      (_, open, name, args, _old, close) => {
        const block = blocks[name];
        if (!block) throw new Error(`${path}: there is no block "${name}"`);
        return `${open}\n${block(...args.trim().split(/\s+/).filter(Boolean))}\n\n${close}`;
      },
    );
    return { file, content };
  });
}
