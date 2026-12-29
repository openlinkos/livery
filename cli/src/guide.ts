import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { leftBefore } from "./before.ts";
import { referenceOf } from "./bring.ts";
import { content } from "./content.ts";
import { type Lock, self } from "./project.ts";
import { count, UserError } from "./say.ts";
import type { Store } from "./store.ts";
import { type Manifest, type Part, partsOf, sectionOf, sectionsOf, styleAt } from "./styles.ts";

/** The words of a comment, as one line. */
const plain = (comment: string) =>
  comment
    .trim()
    .replace(/^\/\*\*?|\*\/$/g, "")
    .replace(/^\s*\* ?/gm, "")
    .replace(/\s+/g, " ")
    .trim();

/** From `at` to the bracket that closes the first one after it. */
function balanced(source: string, at: number): string {
  let depth = 0;
  for (let to = at; to < source.length; to++) {
    if (source[to] === "{") depth++;
    if (source[to] === "}" && --depth === 0) return source.slice(at, to + 1);
  }
  return source.slice(at);
}

export interface Described {
  /** What the comment over it says. */
  remark: string;
  /** Its properties as they are written, or the arguments of a function. */
  takes: string;
}

/** What the source of a component says about it, without a parser: the types stand in the same file. */
export function describe(source: string, name: string): Described {
  const at = new RegExp(`^export (?:async )?(?:function|const) ${name}\\b`, "m").exec(source);
  if (!at) return { remark: "", takes: "" };
  const before = /\/\*\*(?:(?!\*\/)[\s\S])*\*\/\s*$/.exec(source.slice(0, at.index))?.[0] ?? "";
  // The parameters end at the bracket on the depth of the one that opens them.
  const from = source.indexOf("(", at.index);
  let [depth, to] = [0, from];
  for (; to < source.length; to++) {
    if ("([{".includes(source[to] ?? "")) depth++;
    if (")]}".includes(source[to] ?? "") && --depth === 0) break;
  }
  const parameters = source.slice(from + 1, to);
  const types: string[] = [];
  const add = (type: string) => {
    if (types.some((one) => new RegExp(`(interface|type) ${type}\\b`).test(one))) return;
    const found = new RegExp(`^(?:export )?(interface|type) ${type}\\b`, "m").exec(source);
    if (!found) return;
    const end = source.indexOf(";\n", found.index);
    const text =
      found[1] === "interface" || /^[^;]*=[^;{]*\{/.test(source.slice(found.index, end))
        ? balanced(source, found.index)
        : source.slice(found.index, end + 1);
    types.push(text.replace(/^export /, ""));
    // A property can have a type of the same file, which has to be known as well.
    for (const [other] of text.slice(10 + type.length).matchAll(/\b[A-Z]\w+\b/g)) add(other);
  };
  const typed = /\}?\s*:\s*([\w.<>&|\s]+)$/.exec(parameters)?.[1] ?? parameters;
  for (const [type] of typed.matchAll(/\b[A-Z]\w+\b/g)) add(type);
  // Properties with a type of their own say everything. Otherwise the parameters are shown as they are written.
  const isNamed = /^\{[\s\S]*\}\s*:\s*\w+(<[^>]*>)?$/.test(parameters.trim());
  const call = parameters.trim() && `${name}(${parameters.replace(/\s+/g, " ").trim()})`;
  return {
    remark: plain(before),
    takes: [...(isNamed && types.length > 0 ? [] : [call]), ...types].filter(Boolean).join("\n\n"),
  };
}

/** The numbered rules of a style, with their examples. */
export const rulesIn = (rules: string) =>
  [
    ...(sectionOf(rules, "Rules") ?? "").matchAll(
      /^(\d+)\. ([\s\S]*?)(?=^\d+\. |^#|$(?![\s\S]))/gm,
    ),
  ].map(([, number = "", text = ""]) => ({ number: Number(number), text: text.trim() }));
const brief = (rule: string) =>
  rule
    .split("\n\n")[0]
    ?.replace(/\s*\*[^*]+\*$/, "")
    .replace(/\s+/g, " ") ?? "";

/** The paragraph in which a style says how it composes this kind of page. */
function composition(rationale: string, part: Part): string | undefined {
  const words = [part.name, basename(part.file).replace(/(-page|-dialog)?\.tsx$/, "")].map((one) =>
    one.replaceAll("-", " "),
  );
  for (const one of (sectionOf(rationale, "Page composition") ?? "").split(/\n{2,}/)) {
    const [, lead = "", rest = ""] = /^\*\*(.+?)\*\*([\s\S]*)$/.exec(one) ?? [];
    const names = lead
      .toLowerCase()
      .replace(/\.$/, "")
      .split(/, | and /)
      .map((name) => name.replace(/ page$/, ""));
    if (names.some((name) => words.includes(name))) return rest.replace(/^[,.]?\s*/, "").trim();
  }
  return undefined;
}

/** Pages of the example that are made with the file, by how much they show of it. */
function usersOf(root: string, reference: string, file: string): string[] {
  const module = file.replace(/\.tsx?$/, "");
  return readdirSync(join(root, reference, "example"))
    .filter((name) => name.endsWith(".tsx"))
    .map((name) => ({ name, text: readFileSync(join(root, reference, "example", name), "utf8") }))
    .filter(({ text }) => text.includes(`"../${module}"`))
    .sort((one, other) => one.text.length - other.text.length)
    .map(
      ({ name, text }) =>
        `${reference}/example/${name} (${count(text.split("\n").length, "line")})`,
    );
}

const read = (root: string, path: string) => readFileSync(join(root, path), "utf8");

function guideOfPart(root: string, lock: Lock, reference: string, part: Part): string {
  const file = `${lock.path}/${part.file}`;
  const { remark, takes } = describe(read(root, file), part.export);
  const rules = rulesIn(read(root, `${lock.path}/RULES.md`)).filter((one) =>
    new RegExp(`(?<![\\w-])${part.export}(?![\\w-])`).test(one.text),
  );
  const users = usersOf(root, reference, part.file);
  const says =
    part.kind === "recipe" ? composition(read(root, `${lock.path}/RATIONALE.md`), part) : undefined;
  const questions = sectionsOf(content.guides.recipes ?? "").find((one) =>
    one.title.split(", ").includes(part.name),
  );
  return [
    `# ${part.name}`,
    `${part.what}${/[.!?]$/.test(part.what) ? "" : "."}${remark ? `\n${remark}` : ""}`,
    `\`\`\`tsx\nimport { ${part.export} } from "${file.replace(/\.tsx?$/, "")}"; // the path from the root of the project\n\`\`\``,
    takes && `\`\`\`ts\n${takes}\n\`\`\``,
    says && `## How it is composed\n\n${says}`,
    questions?.text && `## Before you go on\n\n${questions.text}`,
    rules.length > 0 &&
      `## Rules that name it\n\n${rules.map((one) => `${one.number}. ${brief(one.text)}`).join("\n")}`,
    users.length > 0 &&
      `## Used in the example\n\n${users
        .slice(0, 3)
        .map((one) => `- ${one}`)
        .join("\n")}${
        part.kind === "recipe" ? `\n\nPictures of the example: ${reference}/example/pictures` : ""
      }`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** The values with the job that each of them has. */
function guideOfValues(root: string, lock: Lock, manifest: Manifest): string {
  const css = readdirSync(join(root, lock.path, "values"))
    .filter((name) => name.endsWith(".css"))
    .map((name) => read(root, `${lock.path}/values/${name}`))
    .join("\n");
  const written = (name: string) =>
    new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(css)?.[1]?.replace(/\s+/g, " ") ?? "";
  const named = content.entries.filter((one) => one.kind === "value" && manifest.values[one.name]);
  const known = new Set(Object.values(manifest.values));
  const more = [...new Set([...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((one) => one[1] ?? ""))]
    .filter((one) => !known.has(one))
    .sort();
  return [
    "# Values",
    `Write \`var(--name)\`. They are declared in ${lock.path}/values. To change one for the project, change it there.`,
    [
      "| Value | Its job | Written as |",
      "| --- | --- | --- |",
      ...named.map((one) => {
        const name = manifest.values[one.name] ?? "";
        return `| \`${name}\` | ${one.what} | \`${written(name).replaceAll("|", "\\|")}\` |`;
      }),
    ].join("\n"),
    `Further values, for the components: ${more.join(" ")}`,
  ].join("\n\n");
}

const rulesOf = (rules: string, topic?: string): string => {
  const parts = sectionsOf(sectionOf(rules, "Rules") ?? "");
  const wanted =
    topic && parts.find((one) => one.title.toLowerCase().includes(topic.toLowerCase()));
  if (wanted) return `# ${wanted.title}\n\n${wanted.text}`;
  return [
    "# Rules",
    sectionOf(rules, "Signature") ?? "",
    ...parts.map(
      (one) =>
        `## ${one.title}\n\n${rulesIn(`## Rules\n\n${one.text}`)
          .map((rule) => `${rule.number}. ${brief(rule.text)}`)
          .join("\n")}`,
    ),
    "## Avoid",
    sectionOf(rules, "Avoid") ?? "",
    `Examples and reasons: ${self} guide rules <title>, such as "lists".`,
  ].join("\n\n");
};

/** Said while the interface before is still loaded, because its sheets can be kept below the style with one line. */
function oldSheetsText(root: string, lock: Lock, style: string): string[] {
  const sheets = leftBefore(root, lock).found.filter((one) => one.rule === "old-sheet").length;
  return sheets > 0
    ? [
        `The project still loads ${count(sheets, "style sheet")} of the interface before. Remove each with the last page that it draws. In a layer below ${style}, or with the values of ${style} in them, they keep the pages as they were.`,
      ]
    : [];
}

/** Prints what somebody who works in the project needs to know about one thing. */
export async function guide(
  root: string,
  lock: Lock,
  store: Store,
  topic: string | undefined,
  more?: string,
): Promise<string> {
  const { manifest } = styleAt(join(root, lock.path));
  const parts = partsOf(manifest);
  const rules = read(root, `${lock.path}/RULES.md`);
  const topics = ["start", "rules", "values", "checks", "states"];
  switch (topic) {
    case undefined:
      return [
        `${self} guide <topic> prints one of these:`,
        `  ${topics.join(", ")}`,
        ...(["recipe", "component", "own"] as const).map(
          (kind) =>
            `  ${{ recipe: "recipes", component: "components", own: `only in ${manifest.name}` }[kind]}: ${parts
              .filter((one) => one.kind === kind)
              .map((one) => one.name)
              .join(", ")}`,
        ),
      ].join("\n");
    case "start":
      return [
        `# Set up ${manifest.name}`,
        `The paths below begin with \`./${basename(lock.path)}\`, seen from the folder that holds it: ${lock.path}.`,
        ...oldSheetsText(root, lock, manifest.name),
        sectionOf(rules, "Set up") ?? "",
        `A whole application that is set up like this: ${await referenceOf(root, lock, store)}/example/app.tsx`,
      ].join("\n\n");
    case "rules":
      return rulesOf(rules, more);
    case "values":
      return guideOfValues(root, lock, manifest);
    default: {
      if (topics.includes(topic)) return content.guides[topic] ?? "";
      const part = parts.find((one) => one.name === topic || one.export === topic);
      if (part) return guideOfPart(root, lock, await referenceOf(root, lock, store), part);
      const instead = manifest.without?.[topic];
      if (instead) return `${manifest.name} has no ${topic}. ${instead}`;
      const near = find(parts, topic).slice(0, 3);
      throw new UserError(
        `There is no guide "${topic}".${near.length > 0 ? ` Did you mean ${near.map((one) => one.name).join(", ")}?` : ""} ${self} guide lists them.`,
      );
    }
  }
}

/** Words that say nothing about what is looked for. */
const empty = new Set(
  "a an the of for to in on with and or my i need want show some that which is are be it this from one component ui".split(
    " ",
  ),
);
const stem = (word: string) => word.replace(/(ies)$/, "y").replace(/(?<=\w{3})(ing|ed|es|s)$/, "");
/** English words, and pairs of Chinese letters, because Chinese is written without spaces. */
function wordsOf(text: string): string[] {
  const latin = (
    text
      .toLowerCase()
      .replaceAll("color", "colour")
      .match(/[a-z0-9]+/g) ?? []
  ).filter((one) => !empty.has(one));
  const chinese = (text.match(/\p{Script=Han}+/gu) ?? []).flatMap((one) =>
    one.length < 3
      ? [one]
      : Array.from({ length: one.length - 1 }, (_, at) => one.slice(at, at + 2)),
  );
  return [...latin.map(stem), ...chinese];
}

/** The parts that fit what somebody needs, the best first. */
export function find(parts: Part[], wanted: string): Part[] {
  const asked = [...new Set(wordsOf(wanted))];
  const phrase = wanted.toLowerCase().trim();
  if (asked.length === 0) return [];
  const score = (part: Part) => {
    const names = [part.name.replaceAll("-", " "), part.export.toLowerCase(), ...part.aliases];
    // The very words, then all words of one name, then single words of names, then of the explanation.
    if (names.some((one) => one.toLowerCase() === phrase)) return 100;
    const whole = names.filter((one) => {
      const words = wordsOf(one);
      return words.length > 0 && words.every((word) => asked.includes(word));
    });
    const named = new Set(names.flatMap(wordsOf));
    const explained = new Set([...wordsOf(part.what), ...wordsOf(part.zh)]);
    const hits = asked.filter((one) => named.has(one)).length;
    const said = asked.filter((one) => !named.has(one) && explained.has(one)).length;
    const longest = Math.max(0, ...whole.map((one) => wordsOf(one).length));
    return longest * 20 + (hits / asked.length) * 15 + (said / asked.length) * 8;
  };
  return parts
    .map((part) => ({ part, points: score(part) }))
    .filter((one) => one.points >= 4)
    .sort((one, other) => other.points - one.points)
    .map((one) => one.part);
}

export function findText(root: string, lock: Lock, wanted: string): string {
  const { manifest } = styleAt(join(root, lock.path));
  const found = find(partsOf(manifest), wanted).slice(0, 5);
  const asked = wordsOf(wanted);
  /** 2 when it is asked for by one of its names, 1 when a name of it is among the words. */
  const fits = ({ name, aliases }: { name: string; aliases: string[] }) =>
    Math.max(
      ...[name.replaceAll("-", " "), ...aliases].map((one) => {
        const words = wordsOf(one);
        const isIn = words.length > 0 && words.every((word) => asked.includes(word));
        return isIn ? (words.length === new Set(asked).size ? 2 : 1) : 0;
      }),
    );
  const values = content.entries
    .filter((one) => one.kind === "value" && manifest.values[one.name])
    .map((one) => ({
      fit: fits(one),
      text: `${one.name}: ${one.what}\n  var(${manifest.values[one.name]})`,
    }));
  const valuesOf = (fit: number) => values.filter((one) => one.fit === fit).map((one) => one.text);
  const isNamed = found[0] && fits({ name: found[0].name, aliases: found[0].aliases }) === 2;
  if (found.length === 0 && values.every((one) => one.fit === 0))
    return `${manifest.name} has nothing for "${wanted}". Compose it from other components and the values of the style, in a file of the project. All parts: ${self} guide`;
  return [
    ...(isNamed ? [] : valuesOf(2)),
    ...found.map(
      (one) =>
        `${one.name}: ${one.what}\n  ${one.export} from ${lock.path}/${one.file}   ${self} guide ${one.name}`,
    ),
    ...(isNamed ? valuesOf(2) : []),
    ...valuesOf(1),
  ].join("\n");
}
