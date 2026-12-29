import { existsSync, globSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { screens } from "@openlinkos/livery-example";
import { checkStyle } from "../../cli/src/check.ts";
import type { Manifest } from "../../cli/src/styles.ts";
import { codesIn, rowsIn, under, wrongReleases } from "../src/documents.ts";

/** The layers of spec/layers.md, and what is handed in beside them. */
export const layers = [
  "People and principles",
  "Foundations",
  "Components",
  "Flows",
  "Pages",
  "Content and words",
  "Accessibility",
  "Charts",
  "Handing in",
] as const;
export type Layer = (typeof layers)[number];

export interface Item {
  layer: Layer;
  /**
   * `open` is missing or wrong. `waits` can only be tried when a page is drawn. `thin` is there, and could say
   * more: nothing is asked for.
   */
  state: "done" | "open" | "waits" | "thin";
  what: string;
  /** One line for each place, or what to do about it. */
  more?: string[];
  /** The step of the skill livery-make-style in which it is done. */
  step: number;
  /** The document that says how. */
  read?: string;
}

export interface Capability {
  id: string;
  what: string;
  widths: (1440 | 390)[];
  required: boolean;
  at: string[];
  tested: string;
}
export type Style = Manifest & {
  promises: {
    sizes: unknown[];
    weights: unknown[];
    /** Nothing until somebody has written it. An empty list says that every corner is square. */
    radii?: unknown[];
    rows: { screen: string; selector: string; count: number };
    mainAction: string;
    longest: number;
  };
  capabilities?: Record<string, "has" | { "stands-in": string } | { "has-not": string }>;
};

export const root = resolve(import.meta.dirname, "../..");
export const read = (path: string) => readFileSync(join(root, path), "utf8");
export const { capabilities } = JSON.parse(read("spec/capabilities.json")) as {
  capabilities: Capability[];
};
const { decisions } = JSON.parse(read("spec/difference.json")) as {
  decisions: Record<string, { positions: Record<string, string>; taken: Record<string, string> }>;
};
/** The layer that spec/layers.md puts a capability into. */
export const layerOf = (id: string): Layer | undefined =>
  layers.find((layer) => codesIn(under(read("spec/layers.md"), layer)).includes(id));

/** What spec/style.schema.json says about each field of `promises`. */
const { properties: promised } = JSON.parse(read("spec/style.schema.json")).properties.promises as {
  properties: Record<string, { description: string }>;
};

const count = (many: number, one: string, more = `${one}s`) => `${many} ${many === 1 ? one : more}`;

/** A document without its comments, which hold the questions of the start. */
const written = (path: string) =>
  existsSync(path) ? readFileSync(path, "utf8").replace(/<!--[\s\S]*?-->/g, "") : "";
const wordsIn = (text: string) => text.split(/\s+/).filter((one) => /\p{L}/u.test(one)).length;

/** The names in the first column of the tables under a heading of the vocabulary. */
const named = (heading: string) =>
  rowsIn(
    read("spec/vocabulary.md")
      .split(/^## /m)
      .find((one) => one.startsWith(heading)) ?? "",
  ).flatMap(([cell = ""]) => codesIn(cell).slice(0, 1));

/** Lines that say something, for a comparison with another style. */
const linesIn = (folder: string, part: string) =>
  globSync(`${part}/**/*.{css,ts,tsx}`, { cwd: folder }).flatMap((path) =>
    readFileSync(join(folder, path), "utf8")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length >= 24),
  );
/** Two official styles, made apart, share less than a quarter of the lines of a part. */
const alike = 0.35;

/** What the files of a style say about each layer, without running anything. */
export function filesOf(folder: string): Item[] {
  const style = JSON.parse(readFileSync(join(folder, "style.json"), "utf8")) as Style;
  const { id } = style;
  const others = globSync("styles/*/style.json", { cwd: root })
    .map((path) => path.split("/")[1] ?? "")
    .filter((other) => other !== id && resolve(root, "styles", other) !== resolve(folder))
    .filter(
      (other) =>
        !(JSON.parse(read(`styles/${other}/style.json`)) as Style).version.startsWith("0."),
    );
  const items: Item[] = [];
  const say = (
    layer: Layer,
    step: number,
    what: string,
    wrong: string[],
    rest: { read?: string; state?: Item["state"] } = {},
  ) =>
    items.push({
      layer,
      step,
      what,
      state: wrong.length === 0 ? "done" : (rest.state ?? "open"),
      ...(wrong.length > 0 && { more: wrong }),
      ...(rest.read && { read: rest.read }),
    });

  // The rationale. A section that only has its heading, or the question of the start, is not written.
  const rationale = written(join(folder, "RATIONALE.md"));
  const section = (title: string) => under(rationale, title);
  const sections: [Layer, number, string[]][] = [
    ["People and principles", 2, ["Who it is for", "Principles"]],
    ["Pages", 3, ["Page composition"]],
    [
      "Foundations",
      5,
      [
        "Type",
        "Colour",
        "Space and density",
        "Shape, elevation and material",
        "Icons and imagery",
        "Motion",
      ],
    ],
    ["Flows", 5, ["Interaction"]],
    ["Content and words", 5, ["Words"]],
    ["Accessibility", 8, ["Accessibility commitments"]],
    ["People and principles", 8, ["Known weaknesses and rejected alternatives", "Decision index"]],
  ];
  for (const [layer, step, titles] of sections)
    say(
      layer,
      step,
      `RATIONALE.md: ${titles.map((one) => `"${one}"`).join(", ")}`,
      titles
        .filter((title) => wordsIn(section(title)) < 25)
        .map((title) => `"${title}" is not written yet`),
      { read: "spec/reasons.md" },
    );

  // People and principles.
  const people = section("Who it is for");
  if (people) {
    say(
      "People and principles",
      2,
      "The tasks stand in an order, the first one first",
      (people.match(/^\d+\. /gm)?.length ?? 0) >= 3
        ? []
        : ['"Who it is for" has no numbered list with at least three tasks'],
      { read: "spec/style.md#the-rationale" },
    );
    say(
      "People and principles",
      2,
      "Facts about people are marked as observed, reported or assumed",
      /\((observed|reported|assumed)/.test(people)
        ? []
        : ['"Who it is for" marks no fact with (observed), (reported) or (assumed)'],
      { read: "spec/style.md#the-rationale" },
    );
  }
  const principles = [...section("Principles").matchAll(/^\*\*\d+\. ([^*]+)\*\*(.*)$/gm)];
  if (section("Principles"))
    say(
      "People and principles",
      2,
      "Three to five principles, and each rules something out",
      [
        ...(principles.length >= 3 && principles.length <= 5
          ? []
          : [`${count(principles.length, "principle")} in the form **1. The principle.**`]),
        ...principles
          .filter((one) => !/rules out/i.test(one[2] ?? ""))
          .map((one) => `"${one[1]}" does not say what it rules out`),
      ],
      { read: "spec/style.md#the-rationale" },
    );
  say(
    "People and principles",
    2,
    "style.json says what the style is and whom it is for",
    (["summary", "for", "notFor", "signature"] as const)
      .filter((key) => !style[key]?.length)
      .map((key) => `\`${key}\` is empty`),
    { read: "spec/style.md#stylejson" },
  );
  const unanswered = Object.keys(decisions).filter(
    (name) => (style.decisions?.[name]?.length ?? 0) < 10,
  );
  say(
    "People and principles",
    3,
    "The eighteen decisions have an answer in style.json",
    unanswered.length === 0
      ? []
      : [`${unanswered.length} of 18 have none: ${unanswered.join(", ")}`],
    { read: "spec/difference.md" },
  );
  const at = (style: string) =>
    Object.fromEntries(Object.entries(decisions).map(([name, one]) => [name, one.taken[style]]));
  const own = at(id);
  const without = Object.keys(own).filter((name) => !own[name]);
  const unknown = Object.entries(own).filter(
    ([name, position]) => position && !decisions[name]?.positions[position],
  );
  say(
    "People and principles",
    3,
    "The style is far enough from every other one",
    without.length > 0
      ? [
          `spec/difference.json has no position of ${id} for ${without.length === 18 ? "any decision" : without.join(", ")}: add "${id}" under \`taken\``,
        ]
      : unknown.length > 0
        ? unknown.map(([name, one]) => `spec/difference.json: "${one}" is no position of ${name}`)
        : others.flatMap((other) => {
            const there = at(other);
            const differ = Object.keys(own).filter((name) => own[name] !== there[name]);
            const first = Object.keys(own).slice(0, 8);
            const same = Object.keys(own).filter((name) => !differ.includes(name));
            const missing = [
              ...(differ.length < 9
                ? [`${differ.length} of 18 decisions differ, and 9 have to`]
                : []),
              ...(differ.filter((name) => first.includes(name)).length < 4
                ? ["fewer than 4 of the first 8 differ"]
                : []),
              ...["work", "hierarchy", "separation"]
                .filter((name) => same.includes(name))
                .map((name) => `\`${name}\` is the same`),
            ];
            return missing.length > 0
              ? [`${other}: ${missing.join("; ")}. The same in both: ${same.join(", ")}`]
              : [];
          }),
    { read: "spec/difference.md" },
  );

  // Foundations, components and pages: the names of the vocabulary.
  const missing = (names: string[], there: Record<string, unknown>) =>
    names.filter((name) => !there[name] && !style.without?.[name]);
  const charts = [
    "line-chart",
    "bar-chart",
    "data-1",
    "data-2",
    "data-3",
    "data-4",
    "data-5",
    "data-6",
  ];
  const values = missing(named("Values"), style.values);
  const components = missing(named("Components"), style.components);
  const recipes = named("Recipes").filter((name) => !style.recipes[name]);
  const either = "or put it under `without` and say what to use instead";
  const lacking = (names: string[], all: number, where: string) =>
    names.length === 0
      ? []
      : [
          `${names.length} of ${all} are not under \`${where}\`: ${names.join(", ")}. Name each, ${either}`,
        ];
  const isChart = (name: string) => charts.includes(name);
  say(
    "Foundations",
    5,
    "Every value of the vocabulary",
    lacking(
      values.filter((name) => !isChart(name)),
      named("Values").length - 6,
      "values",
    ),
    { read: "spec/vocabulary.md#values" },
  );
  say(
    "Components",
    5,
    "Every component of the vocabulary",
    lacking(
      components.filter((name) => !isChart(name)),
      named("Components").length - 2,
      "components",
    ),
    { read: "spec/vocabulary.md#components" },
  );
  say(
    "Charts",
    5,
    "The charts and their colours",
    lacking([...components, ...values].filter(isChart), charts.length, "components` or `values"),
    { read: "spec/layers.md#charts" },
  );
  say(
    "Pages",
    5,
    "Every recipe",
    recipes.length === 0
      ? []
      : [`${recipes.length} of 13 are not under \`recipes\` in style.json: ${recipes.join(", ")}`],
    { read: "spec/recipes.md" },
  );

  // Light and dark: the three values that every page has.
  const css = globSync("values/*.css", { cwd: folder })
    .map((path) => readFileSync(join(folder, path), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""))
    .join("\n");
  const oneMode = ["ground", "page", "text"].filter((name) => {
    const all = [...css.matchAll(new RegExp(`${style.values[name]}\\s*:\\s*([^;}]+)`, "g"))];
    return all.length === 1 && !/light-dark\(|var\(/.test(all[0]?.[1] ?? "");
  });
  say(
    "Foundations",
    5,
    "Ground, page and text have a colour for light and one for dark",
    values.some((name) => ["ground", "page", "text"].includes(name))
      ? ["They are not all declared yet"]
      : oneMode.map((name) => `${style.values[name]} has one colour. \`light-dark()\` holds two`),
    { read: "spec/style.md#values" },
  );
  const { promises } = style;
  say(
    "Foundations",
    5,
    "`promises` in style.json, which the measurements hold the style to",
    [
      ...(["sizes", "weights"] as const).filter((key) => promises[key].length === 0),
      ...(promises.radii ? [] : ["radii"]),
      ...(promises.rows.selector && promises.rows.count ? [] : ["rows"]),
      ...(promises.mainAction ? [] : ["mainAction"]),
      ...(promises.longest ? [] : ["longest"]),
    ].map((key) => `\`${key}\` is empty. ${promised[key]?.description}`),
    { read: "spec/style.md#stylejson" },
  );

  // What `livery check` finds in the folder of a style.
  const places: Record<string, [Layer, number]> = {
    "documents or sections that are missing": ["Handing in", 1],
    "names in style.json that lead nowhere": ["Components", 5],
    "imports that lead out of the style": ["Components", 5],
    "values in style.json that are not declared": ["Foundations", 5],
    "values written outside of values/": ["Foundations", 5],
    "values that nothing uses": ["Foundations", 9],
    "classes that nothing uses": ["Components", 9],
  };
  // Nothing can be wrong in what is not there yet, and that is not the same as done.
  const begun = {
    values: css.includes("--"),
    components: Object.keys(style.components).length > 0,
    recipes: Object.keys(style.recipes).length > 0,
  };
  for (const { what, found: all } of checkStyle(folder)) {
    // A section that is missing was named above, as one that is not written.
    const found = all.filter((one) => !one.words.startsWith("it has no section"));
    const [layer, step] = places[what] ?? ["Handing in", 11];
    if (layer === "Foundations" && !begun.values) continue;
    if (layer === "Components" && !begun.components && !begun.recipes) continue;
    say(
      layer,
      step,
      what.startsWith("documents") ? "Every file of a style is there" : `No ${what}`,
      found.map((one) => `${one.path}${one.line > 1 ? `:${one.line}` : ""} ${one.words}`),
      { read: "spec/style.md" },
    );
  }

  // Parts that were taken from another style.
  for (const [part, layer] of [
    ["values", "Foundations"],
    ["components", "Components"],
    ["recipes", "Pages"],
  ] as const) {
    if (!begun[part]) continue;
    const lines = linesIn(folder, part);
    const taken = others.flatMap((other) => {
      const theirs = new Set(linesIn(join(root, "styles", other), part));
      const share = lines.filter((line) => theirs.has(line)).length / Math.max(1, lines.length);
      return lines.length >= 40 && share > alike
        ? [
            `${Math.round(share * 100)} per cent of the lines in ${part}/ are those of ${other}. Another look on the parts of a style is a variant of it, and a project can make that for itself`,
          ]
        : [];
    });
    say(layer, 5, `${part}/ is the style's own work`, taken, { read: "spec/difference.md" });
  }

  // When to use a component.
  const silent = Object.entries(style.components)
    .filter(([, place]) => {
      const [path = "", part = ""] = place.split("#");
      if (!existsSync(join(folder, path))) return false;
      const text = readFileSync(join(folder, path), "utf8");
      const start = text.search(new RegExp(`export (?:function|const|class) ${part}\\b`));
      return start >= 0 && !text.slice(0, start).trimEnd().endsWith("*/");
    })
    .map(([name]) => name);
  if (begun.components)
    say(
      "Components",
      5,
      "A comment above each component says when it is used",
      silent.length === 0
        ? []
        : [`${silent.length} have none, and \`livery guide\` cannot say it: ${silent.join(", ")}`],
      { read: "spec/layers.md#components", state: "thin" },
    );

  // Rules, and what goes with the style.
  const rules = written(join(folder, "RULES.md"));
  say(
    "Content and words",
    8,
    "RULES.md: signature, set up, rules, what to avoid",
    [
      ...(wordsIn(under(rules, "Signature")) < 6 ? ['"Signature" is not written yet'] : []),
      ...(wordsIn(under(rules, "Set up")) < 6 ? ['"Set up" is not written yet'] : []),
      ...(/^\d+\. .*\bMUST\b/m.test(under(rules, "Rules"))
        ? []
        : ['"Rules" has no numbered rule with MUST or MUST NOT']),
      ...(wordsIn(under(rules, "Avoid")) < 6 ? ['"Avoid" is not written yet'] : []),
    ],
    { read: "spec/style.md#rules" },
  );
  const checks = rowsIn(read("spec/checks.md")).map(([number = "", , , by = ""]) => ({
    number,
    isForPeople: by === "Person",
  }));
  const audit = written(join(folder, "AUDIT.md"));
  const audited = new Map(
    rowsIn(audit).map((cells) => [
      cells[0] ?? "",
      cells.some((cell) => /^not done$/i.test(cell)) ? "not done" : "done",
    ]),
  );
  const undone = checks.filter((one) => audited.get(one.number) !== "done");
  const undecided = rowsIn(under(audit, "Two decisions"))
    .filter((cells) => cells.some((cell) => /^not decided yet$/i.test(cell)))
    .map(([decision]) => `"Two decisions" says nothing yet about: ${decision}`);
  const byPeople = undone.filter((one) => one.isForPeople).map((one) => one.number);
  const byAgents = undone.filter((one) => !one.isForPeople).map((one) => one.number);
  say(
    "Handing in",
    9,
    "AUDIT.md has a result for each check",
    [
      ...(byAgents.length > 0
        ? [`${count(byAgents.length, "check")} without a result: ${byAgents.join(", ")}`]
        : []),
      ...undecided,
    ],
    { read: "spec/checks.md" },
  );
  if (byPeople.length > 0 && byAgents.length === 0)
    say(
      "Handing in",
      9,
      "Checks that only a person can do",
      [`Not done yet: ${byPeople.join(", ")}`],
      { read: "spec/checks.md", state: "thin" },
    );
  const changes = written(join(folder, "CHANGES.md"));
  const isDraft = style.version.startsWith("0.");
  const pictures = globSync("example/pictures/*", { cwd: folder }).length;
  say(
    "Handing in",
    11,
    "Pictures of the example, for a reader who cannot run it",
    pictures > 0 ? [] : [`\`pnpm pictures --style ${id} --examples\` writes them`],
    { read: "spec/contribute.md" },
  );
  say(
    "Handing in",
    11,
    "The version is 1.0.0 or above, in style.json, package.json and CHANGES.md",
    [
      ...(isDraft
        ? [`It is ${style.version}. The site leaves the style out until it is 1.0.0`]
        : []),
      ...(existsSync(join(folder, "package.json")) &&
      (JSON.parse(readFileSync(join(folder, "package.json"), "utf8")) as { version: string })
        .version !== style.version
        ? ["package.json has another version than style.json"]
        : []),
      ...(under(changes, `${style.version.replaceAll(".", "\\.")}.*`)
        ? []
        : [`CHANGES.md says nothing about ${style.version}`]),
      ...(isDraft ? [] : wrongReleases("CHANGES.md", changes)),
    ],
    { read: "spec/style.md#versions" },
  );

  // Every capability has an entry, and nothing required is missing.
  const declared = style.capabilities ?? {};
  const silentAbout = capabilities.filter((one) => !declared[one.id]).map((one) => one.id);
  const refused = capabilities
    .filter((one) => {
      const entry = declared[one.id];
      return one.required && typeof entry === "object" && "has-not" in entry;
    })
    .map((one) => one.id);
  say(
    "Flows",
    5,
    "`capabilities` in style.json says for each line whether people can do it",
    [
      ...(silentAbout.length > 0
        ? [
            `${silentAbout.length} of ${capabilities.length} have no entry: ${silentAbout.join(", ")}`,
          ]
        : []),
      ...refused.map((name) => `${name} is required and cannot be \`has-not\``),
    ],
    { read: "spec/capabilities.md" },
  );
  return items;
}

/** The addresses of the example that the measurements and the pictures go through. */
export const addresses = screens.map((one) => one.address);
