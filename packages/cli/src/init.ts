// Puts Livery and a style into a project that has React and Vite. Looks at everything before it
// installs, and installs before it writes, so that a project is changed as a whole or not at all.
import { existsSync } from "node:fs";
import { join, posix } from "node:path";
import { accentFrom, accentIn, brandSheet } from "./brand.ts";
import { type Change, read, write, writeChange } from "./changes.ts";
import { checkCode } from "./check.ts";
import { filesIn, isOwn } from "./check-files.ts";
import type { Given, Run } from "./commands.ts";
import {
  appearanceCode,
  entryIn,
  pathAsWritten,
  routesIn,
  settingsText,
  wrapped,
} from "./entry.ts";
import { instructions, withInstructions } from "./instructions.ts";
import { importantIn, inLegacyLayer, isLayered } from "./legacy.ts";
import { add, managerOf } from "./packages.ts";
import {
  filesNamingAStyle,
  filesOf,
  installed,
  livery,
  openProject,
  type Project,
  packagesOf,
  readSettings,
  settingsFile,
  shortName,
  styleFrom,
  versionOf,
  wanted,
} from "./project.ts";
import { columns, count, exitCode, Stop } from "./result.ts";
import { edited, importsIn, parse } from "./source.ts";
import { specificationFor } from "./specification.ts";
import { manifestOf, openAsks, writeAsks } from "./style-manifest.ts";

const code = /\.[cm]?[jt]sx?$/;

/** What makes a project one that this command does not know, with what it is called. */
const others: Readonly<Record<string, string>> = {
  next: "Next.js",
  "@remix-run/react": "Remix",
  "@react-router/dev": "React Router as a framework",
  "@tanstack/react-start": "TanStack Start",
  gatsby: "Gatsby",
  astro: "Astro",
  expo: "Expo",
  vue: "Vue",
  svelte: "Svelte",
  "@angular/core": "Angular",
  "solid-js": "Solid",
  preact: "Preact",
};

const majorOf = (version: string | undefined) =>
  Number(/\d+/.exec(version ?? "")?.[0] ?? Number.NaN);

/** Says plainly what is not supported. A guess would leave a project half changed. */
function refuseUnknown(project: Project, entry: string | undefined): void {
  const has = new Set(packagesOf(project));
  if (!has.has("react"))
    throw new Stop("this project does not have React, and Livery is for React 19");
  const { range } = wanted(project, "react") ?? {};
  const version = versionOf(project.root, "react") ?? range;
  if (majorOf(version) < 19)
    throw new Stop(`Livery needs React 19, and this project has ${version}. Update React first`);
  if (entry) return;
  const other = Object.keys(others).find((name) => has.has(name));
  const byHand = `livery init knows React with Vite. In another project, name the file that renders the product
with --entry <file>, or do by hand what https://livery.openlinkos.com/start shows`;
  if (other) throw new Stop(`this is a project with ${others[other]}. ${byHand}`);
  if (!has.has("vite")) throw new Stop(`this project does not have Vite. ${byHand}`);
}

/** The sheets that the code loads: files of the project, and those of packages with who loads them. */
function sheetsLoaded(root: string, files: readonly string[]) {
  const own = new Set<string>();
  const others = new Set<string>();
  const packages: { file: string; start: number; end: number; name: string }[] = [];
  for (const file of files) {
    const text = read(root, file);
    if (!/\.(css|scss|sass|less)\b/.test(text)) continue;
    for (const { source } of importsIn(parse(file, text).program)) {
      const name = source.value;
      if (!/\.(css|scss|sass|less)$/.test(name) || name.startsWith("@openlinkos/livery")) continue;
      // `/src/index.css` is a file of the project, and so is one that begins with an alias.
      const path = name.startsWith("/")
        ? name.slice(1)
        : posix.normalize(posix.join(posix.dirname(file), name));
      const alias = name.replace(/^(@|~)\//, "src/");
      const found = [path, alias].find((one) => existsSync(join(root, one)));
      if (found) (found.endsWith(".css") ? own : others).add(found);
      else if (!/^[./]/.test(name))
        packages.push({ file, start: source.start, end: source.end, name });
    }
  }
  return { own: [...own], others: [...others], packages };
}

/** Sheets that a page loads by itself, where no layer can be given from here. */
function sheetsLinked(root: string): readonly string[] {
  if (!existsSync(join(root, "index.html"))) return [];
  const html = read(root, "index.html").replace(/<!--[\s\S]*?-->/g, "");
  const links = [...html.matchAll(/<link\b[^>]*rel=["']?stylesheet[^>]*>/g)].flatMap(
    ([tag]) => /href=["']([^"']+)/.exec(tag)?.[1] ?? [],
  );
  const inside = /<style\b/.test(html) ? ["a <style> in it"] : [];
  // These have nothing but the files of fonts.
  return [...links.filter((href) => !href.includes("fonts.googleapis.com")), ...inside];
}

interface Legacy {
  readonly changes: readonly Change[];
  readonly notes: readonly string[];
}

/** The CSS that was there, in the layer that is weaker than every component. */
function legacyChanges(root: string, folder: string, files: readonly string[]): Legacy {
  const { own, others, packages } = sheetsLoaded(root, files);
  const changes: Change[] = [];
  const notes: string[] = [];
  let important = 0;
  for (const file of own) {
    const before = read(root, file);
    important += importantIn(before);
    if (isLayered(before)) continue;
    const what = "is in the layer livery.legacy, weaker than every component";
    changes.push({ file, before, after: inLegacyLayer(before), what });
  }
  if (packages.length > 0) {
    const names = [...new Set(packages.map(({ name }) => name))];
    const file = posix.join(folder, "legacy.css");
    const text = `@import "${livery}/layers.css";
${names.map((name) => `@import "${name}" layer(livery.legacy);\n`).join("")}`;
    const before = existsSync(join(root, file)) ? read(root, file) : undefined;
    if (before === undefined) {
      const what = "loads the CSS of packages, in the same layer";
      changes.push({ file, after: text, what });
      for (const user of new Set(packages.map(({ file }) => file))) {
        const code = read(root, user);
        const path = posix.relative(posix.dirname(user), file);
        const mine = packages.filter((one) => one.file === user);
        const edits = mine.map(({ start, end }, at) => {
          const quote = code[start] ?? '"';
          const sheet = `${quote}${path.startsWith(".") ? path : `./${path}`}${quote}`;
          if (at === 0) return { start, end, text: sheet };
          // The second one of a file is loaded by the first.
          const line = code.lastIndexOf("\n", start) + 1;
          const next = code.indexOf("\n", end);
          return { start: line, end: next < 0 ? code.length : next + 1, text: "" };
        });
        const after = edited(code, edits);
        changes.push({ file: user, before: code, after, what: `loads ${file} instead` });
      }
    } else {
      notes.push(`${file} is there already, so ${names.join(", ")} stays as it is loaded now.`);
    }
  }
  if (others.length > 0) {
    notes.push(`Put what ${others.join(", ")} writes into @layer livery.legacy { … } yourself: outside of
  every layer it wins over all components. Variables and mixins stay outside of the braces.`);
  }
  const linked = sheetsLinked(root);
  if (linked.length > 0) {
    notes.push(`index.html loads ${linked.join(", ")}. Nothing puts that into a layer, so it wins over all
  components. Import it from the code instead, and call livery init again.`);
  }
  if (important > 0) {
    notes.push(`The old CSS has ${count(important, "!important", "times !important")}. It wins over every component: take it
  away where it meets one.`);
  }
  return { changes, notes };
}

/** One file can be changed for two reasons. The second one goes on from the first. */
function merged(changes: readonly Change[]): readonly Change[] {
  const files = new Map<string, Change>();
  for (const change of changes) {
    const known = files.get(change.file);
    files.set(
      change.file,
      known ? { ...known, after: change.after, what: `${known.what}, ${change.what}` } : change,
    );
  }
  return [...files.values()].filter(({ before, after }) => before !== after);
}

export const run: Run = async ({ words, options, folder, version, tell }: Given) => {
  if (words[0]) throw new Stop(`"${words[0]}" is too much. The style is --style`, exitCode.usage);
  const project = openProject(folder);
  const { root } = project;
  const dry = options["dry-run"] === true;
  const accent = options.accent as string | undefined;
  if (accent) accentFrom(accent);

  const naming = filesNamingAStyle(root);
  const worn = naming.flatMap(({ styles }) => styles)[0];
  const style = options.style ? styleFrom(String(options.style)) : (worn ?? styleFrom("folio"));
  if (worn && worn !== style) {
    const how = `livery switch ${shortName(style)} changes it`;
    throw new Stop(`the project wears ${shortName(worn)} already. ${how}`, exitCode.usage);
  }

  // Everything is read before anything is changed.
  const files = filesOf(root, code);
  const named = options.entry as string | undefined;
  refuseUnknown(project, named);
  if (named && !existsSync(join(root, named)))
    throw new Stop(`there is no "${named}"`, exitCode.usage);
  const entry = named ?? entryIn(root);
  if (!entry) {
    const why =
      'index.html has no <script type="module" src="…"> that starts a file of this project';
    throw new Stop(`${why}. Name the file that renders the product with --entry <file>`);
  }
  const pages = posix.dirname(entry);
  const typescript = /\.tsx?$/.test(entry);
  const end = typescript ? ".tsx" : ".jsx";
  const appearance = naming[0]?.file ?? posix.join(pages, `Appearance${end}`);
  const manager = managerOf(root);
  const command = `${manager.exec} livery`;

  const changes: Change[] = [];
  const notes: string[] = [];
  if (!options["leave-css"]) {
    const legacy = legacyChanges(root, pages, files);
    changes.push(...legacy.changes);
    notes.push(...legacy.notes);
  }
  let router: string | undefined;
  if (!worn) {
    const known = changes.find(({ file }) => file === entry);
    const before = read(root, entry);
    const now = known?.after ?? before;
    const from = pathAsWritten(before, "Appearance", end);
    const { code: after, router: around } = wrapped(entry, now, "Appearance", from);
    router = around;
    changes.push({ file: entry, before, after, what: `renders the product in ${appearance}` });
  }
  const brand = posix.join(posix.dirname(appearance), "brand.css");
  const hasBrand = existsSync(join(root, brand));
  if (!worn) {
    const like = read(root, entry);
    const after = appearanceCode({
      style,
      brand: accent !== undefined || hasBrand,
      router,
      typescript,
      like,
    });
    const what = `the one file that names the style, ${shortName(style)}`;
    changes.push({ file: appearance, after, what });
  } else if (accent && !read(root, appearance).includes("brand.css")) {
    notes.push(`Import "./brand.css" in ${appearance}, after the sheet of the style.`);
  }
  const agents = existsSync(join(root, "AGENTS.md")) ? read(root, "AGENTS.md") : undefined;
  const told = withInstructions(agents, instructions({ command, appearance, folder: pages }));
  changes.push({
    file: "AGENTS.md",
    ...(agents !== undefined && { before: agents }),
    after: told,
    what: "tells coding agents how pages are written here",
  });
  const claude = existsSync(join(root, "CLAUDE.md")) ? read(root, "CLAUDE.md") : undefined;
  if (claude !== undefined && !claude.includes("AGENTS.md"))
    notes.push(
      "CLAUDE.md does not mention AGENTS.md. A line @AGENTS.md in it brings the section there.",
    );
  if (!existsSync(join(root, settingsFile))) {
    const { pages: addresses, open } = routesIn(files, (file) => read(root, file));
    const after = settingsText(addresses, pages);
    if (open.length > 0) {
      notes.push(`Name an example of ${open.join(", ")} under "pages" in ${settingsFile}, such as
  ${(open[0] ?? "").replace(/[:$]\w+|\*/g, "1")}, for livery shot to take a picture of it.`);
    }
    changes.push({
      file: settingsFile,
      after,
      what: "the pages for livery shot, the folders for check",
    });
  }

  const missing = [
    { name: livery, dev: false },
    { name: style, dev: false },
    { name: `${livery}-cli`, dev: true },
  ].filter(({ name }) => !wanted(project, name) || (!dry && !installed(root, name)));
  // The packages of Livery have one version together. A style of somebody else has its own.
  const withRange = ({ name }: { name: string }) =>
    name.startsWith("@openlinkos/") ? `${name}@^${version}` : name;
  const [forUse, forWork] = [false, true].map((dev) =>
    missing.filter((one) => one.dev === dev).map(withRange),
  ) as [string[], string[]];

  if (missing.length > 0 && !dry && !options["no-install"]) {
    tell(`${manager.name}: ${missing.map(withRange).join(", ")}`);
    if (forUse.length > 0) await add(project, manager, forUse);
    if (forWork.length > 0) await add(project, manager, forWork, { dev: true });
  }
  const isThere = installed(root, style) !== undefined;
  const manifest = isThere ? manifestOf(root, style) : undefined;
  if (accent) {
    const before = hasBrand ? read(root, brand) : undefined;
    if (before !== undefined && accentIn(before) === undefined) {
      notes.push(`${brand} was not made by this command, so it stays as it is.`);
    } else if (manifest) {
      const after = brandSheet(accent, manifest, specificationFor(root));
      const what = `the accent ${accent} in the places of ${manifest.title}`;
      changes.push({ file: brand, ...(before !== undefined && { before }), after, what });
      if (manifest.brand)
        notes.push(`${manifest.title} asks of an accent: ${manifest.brand.limits}`);
    } else {
      notes.push(`${brand} is made from the values of the style, once ${style} is installed.`);
    }
  }

  const todo = merged(changes);
  if (!dry) write(root, todo);

  const { check } = readSettings(root);
  const paths = check.length > 0 ? check : [pages];
  const settings = readSettings(root);
  const read1 = filesIn(
    root,
    paths.filter((path) => existsSync(join(root, path))),
  );
  const findings = read1.flatMap((file) => {
    const changed = dry ? todo.find((one) => one.file === file)?.after : undefined;
    return checkCode(changed ?? read(root, file), file, {
      own: isOwn(root, settings, join(root, file)),
    });
  });
  const inFiles = new Set(findings.map(({ file }) => file)).size;

  const asks = openAsks(
    manifest?.asks ?? [],
    router ? "navigate=" : "",
    accent !== undefined || hasBrand,
  );
  const install = missing.length > 0 && (dry || options["no-install"] === true);
  const list = dry
    ? todo.map((change) => `${writeChange(change)}\n`).join("")
    : columns(todo.map(({ file, what }) => [file, what]));
  const packages = missing.map(withRange);
  const output = [
    todo.length === 0 && missing.length === 0 ? "Everything is there already.\n" : list,
    packages.length > 0 &&
      (install
        ? `${dry ? "It would add" : "Add"} ${packages.join(", ")}.\n`
        : `Added ${packages.join(", ")} with ${manager.name}.\n`),
    notes.length > 0 && `To look at\n${notes.map((note) => `  ${note}\n`).join("")}`,
    asks.length > 0 && !worn && `${manifest?.title} asks of a project\n${writeAsks(asks)}`,
    findings.length > 0
      ? `livery check finds ${count(findings.length, "problem")} in ${count(inFiles, "file")} of ${count(read1.length, "file")}
  ${command} check --summary         says how many of what kind are where
  ${command} check --write-baseline  keeps them, so that check --baseline fails only on new ones
  ${command} find <words>            says which component is for something\n`
      : `livery check finds nothing in ${count(read1.length, "file")}.\n`,
  ];
  return {
    code: exitCode.ok,
    output: output.filter(Boolean).join("\n"),
    data: {
      style,
      appearance,
      entry,
      manager: manager.name,
      written: !dry,
      files: todo.map(({ file, before, what }) => ({ file, new: before === undefined, what })),
      packages: { names: packages, installed: packages.length > 0 && !install },
      notes,
      asks,
      check: { files: read1.length, problems: findings.length, inFiles },
    },
  };
};
