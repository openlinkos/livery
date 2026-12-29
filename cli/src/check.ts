import { existsSync, readFileSync, statSync } from "node:fs";
import { join, posix } from "node:path";
import {
  anyOf,
  declared as declaredIn,
  escaped,
  type Finding,
  find,
  readJson,
  type Source,
  sources,
  withoutComments,
} from "./files.ts";
import { type Lock, type Package, packageOf } from "./project.ts";
import type { RuleName } from "./rules.ts";
import { isCopied } from "./store.ts";
import { type Manifest, styleAt } from "./styles.ts";

export interface Count {
  what: string;
  found: Finding[];
}

const colour =
  /#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b(?!["']?\s*(?:\)|>)?\s*\{)|\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab)\(\s*(?!from\b)[\d.]/i;
const measured =
  /(?:^|[\s;{])(font-size|font-weight|border-radius|letter-spacing|transition|animation)\s*:\s*([^;{}]+)/;
/** What a number may be without being a decision: nothing, a share, a full round, or the turn of a row. */
const plain = (value: string) =>
  !/(?<![\w.-])(?:\d*\.)?\d+(px|rem|pt|ms|s)\b|^\s*[1-9]00\s*$/.test(
    value
      .replace(/var\([^()]*\)/g, "")
      .replace(/\*\s*[\d.]+m?s/g, "")
      .replace(/\b0(px|ms|s)?\b|999?9?px/g, ""),
  );

const isCss = (one: Source) => /\.(css|scss|less)$/.test(one.path);

/** Colours, sizes of text, corners and times that are written where they are used and not taken from the style. */
const rawValues = (files: Source[]): Finding[] => [
  ...find(
    files,
    new RegExp(colour, "gi"),
    (match) => /^[a-z]+\([^)]*\)/i.exec(match.input.slice(match.index))?.[0] ?? match[0],
  ),
  ...find(files.filter(isCss), measured, (match) =>
    plain(match[2] ?? "") ? null : `${match[1]}: ${match[2]?.trim().replace(/\s+/g, " ")}`,
  ),
];

const names = (files: Source[], pattern: RegExp) =>
  new Set(
    files.flatMap(({ text }) =>
      [...withoutComments(text).matchAll(pattern)].map((match) => match[1] ?? ""),
    ),
  );

export interface FileFinding extends Finding {
  rule: RuleName;
}

/** What a change of style left behind in a project, and what is not from the style. */
export function checkFiles(root: string, lock: Lock): FileFinding[] {
  const { manifest } = styleAt(join(root, lock.path));
  const files = sources(root, lock.source, [lock.path, ...(lock.old ? [lock.old] : [])]).filter(
    (one) => !/(^|\/)(tests?|e2e|__tests__)\/|\.(test|spec|stories)\./.test(one.path),
  );
  const style = sources(root, [lock.path]);
  const packages = existsSync(join(root, "package.json"))
    ? [{ path: "package.json", text: readFileSync(join(root, "package.json"), "utf8") }]
    : [];
  const classes = names(style.filter(isCss), /\.([a-z][\w-]*)/g);
  const ids = names(style, /\bid="([a-z][\w-]*)"/g);
  const own = declaredIn(files);
  const properties = new Set([...declaredIn(style), ...own]);
  const prefixed = new RegExp(`(?<![\\w-])(${escaped(manifest.prefix)}[\\w-]*[\\w])`);
  const as = (rule: RuleName, found: Finding[]): FileFinding[] =>
    found.map((one) => ({ rule, ...one }));
  return [
    ...(lock.old && existsSync(join(root, lock.old))
      ? as("old-style", [{ path: lock.old, line: 1, words: "the folder of the old style" }])
      : []),
    ...(lock.replaces.length > 0
      ? as(
          "old-style",
          find([...files, ...packages], anyOf(lock.replaces), (match) =>
            own.has(match[0])
              ? `${match[0]}, which the project declares itself: give it another name`
              : match[0],
          ),
        )
      : []),
    ...as("raw-value", rawValues(files)),
    ...as(
      "unknown-class",
      find(files, prefixed, (match) =>
        classes.has(match[1] ?? "") ||
        ids.has(match[1] ?? "") ||
        files.some((one) => isCss(one) && one.text.includes(`.${match[1]}`))
          ? null
          : (match[1] ?? ""),
      ),
    ),
    ...as(
      "undeclared-value",
      find(files, /var\((--[\w-]+)\)/, (match) =>
        properties.has(match[1] ?? "") ? null : (match[1] ?? ""),
      ),
    ),
  ];
}

const documents: Record<string, string[]> = {
  "RATIONALE.md": [
    "Who it is for",
    "Principles",
    "Page composition",
    "Interaction",
    "Type",
    "Colour",
    "Space and density",
    "Shape, elevation and material",
    "Icons and imagery",
    "Motion",
    "Words",
    "Accessibility commitments",
    "Known weaknesses and rejected alternatives",
    "Decision index",
  ],
  "RULES.md": ["Signature", "Set up", "Rules", "Avoid"],
  "CHANGES.md": [],
  "AUDIT.md": [],
  "LICENSES.md": [],
};

/** What a file takes from another place: `import`, `export … from`, and in a style sheet `@import` and `url()`. */
const taken =
  /^[ \t]*(?:(?:import|export)\b[^"'`;=()]*?\bfrom|import)\s*["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']/;
const takenByCss = /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)|\burl\(\s*["']?([^"')]+)/;

/**
 * What a project would not find when it has only the copy of the style: the example, what stands beside the folder,
 * and packages that the style does not name as its own.
 */
function foreign(folder: string, own: Source[]): Finding[] {
  const { dependencies, peerDependencies }: Package = packageOf(folder) ?? {};
  const packages = { ...dependencies, ...peerDependencies };
  const why = (path: string, from: string) => {
    const to = posix.join(posix.dirname(path), from);
    // In a style sheet the name alone is a file beside it.
    if (from.startsWith(".") || (path.endsWith(".css") && existsSync(join(folder, to))))
      return to.startsWith("..") || to === "example" || !isCopied(to)
        ? "a project gets nothing from there"
        : undefined;
    const [scope = "", name] = from.split("/");
    return (scope.startsWith("@") ? `${scope}/${name}` : scope) in packages
      ? undefined
      : "it is not under `dependencies` in package.json";
  };
  const say = (match: RegExpExecArray, path: string) => {
    const from = match[1] ?? match[2] ?? "";
    const said = /^(data:|#)/.test(from) ? undefined : why(path, from);
    return said ? `${from}: ${said}` : null;
  };
  return own.flatMap((one) =>
    find([one], isCss(one) ? takenByCss : taken, (match) => say(match, one.path)),
  );
}

/** Whether the folder of a style holds what the specification asks for. */
export function checkStyle(folder: string): Count[] {
  const manifest = readJson<Manifest>(join(folder, "style.json"));
  const own = sources(folder, ["."], ["example", "node_modules"]);
  const example = sources(folder, ["example"]);
  const css = own.filter(isCss);
  const values = own.filter((one) => one.path.startsWith("values/"));
  const said = (path: string, words: string): Finding => ({ path, line: 1, words });

  const pointed = [
    ...Object.entries(manifest.components),
    ...Object.entries(manifest.recipes),
    ...Object.entries(manifest.own).map(([name, one]) => [name, one.file] as const),
  ].flatMap(([name, place]) => {
    const [path = "", part] = place.split("#");
    if (!existsSync(join(folder, path)))
      return [said("style.json", `${name}: ${path} does not exist`)];
    const text = readFileSync(join(folder, path), "utf8");
    return part && !new RegExp(`export (?:function|const|class) ${part}\\b`).test(text)
      ? [said(path, `${name}: it does not export ${part}`)]
      : [];
  });

  const declared = names(values, /(--[\w-]+)\s*:/g);
  const used = names([...own, ...example], /var\((--[\w-]+)/g);
  const text = [...own, ...example]
    .filter((one) => !isCss(one))
    .map((one) => one.text)
    .join("\n");
  const classes = names(css, new RegExp(`\\.(${escaped(manifest.prefix)}[\\w-]+)`, "g"));

  return [
    {
      what: "documents or sections that are missing",
      found: Object.entries(documents).flatMap(([path, headings]) => {
        if (!existsSync(join(folder, path)) || statSync(join(folder, path)).size === 0)
          return [said(path, "it is missing")];
        const titles = [
          ...readFileSync(join(folder, path), "utf8").matchAll(/^#+ (?:\d+\.? )?(.+)$/gm),
        ].map((match) => match[1]);
        return headings
          .filter((one) => !titles.includes(one))
          .map((one) => said(path, `it has no section "${one}"`));
      }),
    },
    { what: "names in style.json that lead nowhere", found: pointed },
    {
      what: "imports that lead out of the style",
      found: foreign(folder, own),
    },
    {
      what: "values in style.json that are not declared",
      found: Object.entries(manifest.values).flatMap(([job, name]) =>
        declared.has(name) ? [] : [said("style.json", `${job}: ${name}`)],
      ),
    },
    {
      what: "values written outside of values/",
      found: rawValues(own.filter((one) => !one.path.startsWith("values/"))),
    },
    {
      what: "values that nothing uses",
      found: [...declared]
        .filter(
          (name) =>
            !used.has(name) &&
            !Object.values(manifest.values).includes(name) &&
            !text.includes(name.replace(/\d+$/, "${")),
        )
        .map((name) => said("values/", name)),
    },
    {
      what: "classes that nothing uses",
      found: [...classes]
        .filter((name) => !text.includes(name))
        .map((name) => said(manifest.css, name)),
    },
  ];
}
