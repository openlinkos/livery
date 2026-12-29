import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { writeNote, writeSkills } from "./agents.ts";
import { type Files, sha256 } from "./archive.ts";
import { content, isBuilt } from "./content.ts";
import { declared, readJson, sources } from "./files.ts";
import {
  frameworkOf,
  type Lock,
  managerOf,
  packageOf,
  packagesBelow,
  paths,
  readLock,
  sourceOf,
  write,
  writeIgnore,
} from "./project.ts";
import { list, UserError } from "./say.ts";
import { isCopied, newest, type Store, type StyleRelease } from "./store.ts";
import { type Manifest, manifestIn, styleAt, textIn } from "./styles.ts";

/** The style with this name, such as `ledger` or `ledger@1.2.0`. */
export async function releaseOf(
  store: Store,
  wanted: string,
): Promise<StyleRelease & { id: string }> {
  const [id = "", version] = wanted.split("@");
  const { styles } = await store.index();
  const all = styles[id];
  if (!all?.length)
    throw new UserError(
      `There is no style "${id}". There are: ${Object.entries(styles)
        .map(([name, [one]]) => `${name} (${one?.summary})`)
        .join("; ")}`,
    );
  const release = version ? all.find((one) => one.version === version) : newest(all);
  if (!release)
    throw new UserError(
      `There is no ${id} ${version}. There are: ${all.map((one) => one.version).join(", ")}.`,
    );
  return { id, ...release };
}

/** What to say when the command runs in a folder without a package.json, such as the root of a repository that has a server beside the interface. */
function elsewhereText(root: string, words: string): string {
  const none = `There is no package.json in ${root}`;
  const below = packagesBelow(root);
  if (below.length === 0)
    return `${none}. The components of a style are written in React. For a new project make one first, for example with: npm create vite@latest . -- --template react-ts. For an existing project go into its folder. Then run this again.`;
  const names = below.map(({ path, react }) => `${path}${react ? " (with React)" : ""}`);
  const there = `${none}, but there is one in ${list(names.length > 8 ? [...names.slice(0, 8), `${names.length - 8} more folders`] : names)}.`;
  const { path, react } = below[0] ?? {};
  if (!react)
    return `${there} None of them has React, and the components of a style are written in it. For a new interface make a project first, for example with: npm create vite@latest web -- --template react-ts. Then run this again in its folder.`;
  // The one file was downloaded into this folder, and nobody needs it here.
  const isHere =
    isBuilt && realpathSync(dirname(fileURLToPath(import.meta.url))) === realpathSync(root);
  const tool = basename(fileURLToPath(import.meta.url));
  return `${there} Run this again in the folder of the interface, for example: ${
    isHere
      ? `mv ${tool} ${path}/ && cd ${path} && node ${tool} ${words}`
      : `cd ${path} && livery ${words}`
  }. Nothing was changed.`;
}

/** Says what is missing for a style, before anything is written. `words` is how the command was called. */
export function mustBeReact(root: string, words: string) {
  if (!packageOf(root)) throw new UserError(elsewhereText(root, words));
  const { react, other } = frameworkOf(root);
  if (react) return;
  throw new UserError(
    other
      ? `This project is written in ${other}, and the components of a style are written in React. There is no version for ${other}. Nothing was changed.`
      : "This project does not have React, and the components of a style are written in it. Install react and react-dom 19, then run this again. Nothing was changed.",
  );
}

/** What stays the same as long as a version works in the same way: the first number, and those after a leading 0. */
const major = (version = "") => /(?:\b0\.)*\d+/.exec(version)?.[0];

export interface Installs {
  /** Adds packages, so the interface that is there stays as it is. */
  now: string[];
  /** Replaces a version on which the interface that is there is built. */
  later: string[];
}

/** The lines that install the packages of a style that the project does not have in this version. */
export function installs(root: string, files: Files): Installs {
  const needed = JSON.parse(textIn(files, "package.json") || "{}") as Record<
    string,
    Record<string, string> | undefined
  >;
  const own = packageOf(root) ?? {};
  const has = { ...own.dependencies, ...own.devDependencies };
  const missing = (all: Record<string, string> = {}, isLater: boolean) =>
    Object.entries(all)
      .filter(([name, version]) => !name.startsWith("@openlinkos/") && has[name] !== version)
      .filter(([name, version]) => isLater === (name in has && major(has[name]) !== major(version)))
      .map(([name, version]) => `${name}@${version}`);
  const manager = managerOf(root);
  const add = { npm: "npm install", pnpm: "pnpm add", yarn: "yarn add", bun: "bun add" }[manager];
  const react = Number(/\d+/.exec(has.react ?? "")?.[0] ?? 0);
  const types = Object.fromEntries(
    Object.entries(needed.devDependencies ?? {}).filter(([name]) => name.startsWith("@types/")),
  );
  const isTyped = existsSync(join(root, "tsconfig.json"));
  const lines = (isLater: boolean) => {
    const main = missing(needed.dependencies, isLater);
    const dev = isTyped ? missing(types, isLater) : [];
    return [
      ...(main.length > 0 ? [`${add} ${main.join(" ")}`] : []),
      ...(dev.length > 0 ? [`${add} -D ${dev.join(" ")}`] : []),
    ];
  };
  return {
    now: lines(false),
    later: [...(react > 0 && react < 19 ? [`${add} react@19 react-dom@19`] : []), ...lines(true)],
  };
}

/** The line that installs what the command needs to open pages. */
export const browserLine = (root: string) =>
  ({
    npm: "npm install -D playwright && npx playwright install chromium",
    pnpm: "pnpm add -D playwright && pnpm exec playwright install chromium",
    yarn: "yarn add -D playwright && yarn playwright install chromium",
    bun: "bun add -D playwright && bunx playwright install chromium",
  })[managerOf(root)];

const packagesIn = (files: Files) => {
  const all = JSON.parse(textIn(files, "package.json") || "{}") as Record<
    string,
    Record<string, string>
  >;
  return Object.keys({ ...all.dependencies, ...all.devDependencies }).filter(
    (one) => !one.startsWith("@openlinkos/"),
  );
};

export interface Parted {
  /** Texts that only the old style has, so that `livery check` finds what is left of it. */
  only: string[];
  /** Names of values that both have. The same name can have another job in the new one. */
  both: string[];
}

/** What only the old style has, and what both have. */
export function parted(root: string, old: { path: string; files?: Files }, files: Files): Parted {
  const place = join(root, old.path);
  const there = existsSync(join(place, "style.json"));
  const text = [...files]
    .filter(([path]) => isCopied(path) && /\.(css|tsx?)$/.test(path))
    .map(([path, data]) => ({ path, text: data.toString("utf8") }));
  const [before, now] = [declared(sources(root, [old.path])), declared(text)];
  const kept = new Set(packagesIn(files));
  return {
    only: [
      `${basename(old.path)}/`,
      ...(there ? [styleAt(place).manifest.prefix] : []),
      ...[...before].filter((one) => !now.has(one)).sort(),
      ...(old.files ? packagesIn(old.files) : [])
        .filter((one) => !kept.has(one))
        .map((one) => `"${one}"`),
    ],
    both: [...before].filter((one) => now.has(one)).sort(),
  };
}

/** The one file of the command, as it runs now. In a clone it is the one that was built last. */
export function toolHere(): string {
  if (isBuilt) return fileURLToPath(import.meta.url);
  const built = fileURLToPath(new URL("../dist/livery.mjs", import.meta.url));
  if (!existsSync(built))
    throw new UserError(
      "The command has not been built in this clone. Build it with: pnpm --filter ./cli run build",
    );
  return built;
}

/** Puts the command into the project. A copy that was downloaded into its root goes there. */
export function keepTool(root: string) {
  const here = toolHere();
  const target = join(root, paths.tool);
  if (existsSync(target) && realpathSync(target) === realpathSync(here)) return;
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, readFileSync(here));
  if (
    isBuilt &&
    realpathSync(dirname(here)) === realpathSync(root) &&
    basename(here) === "livery.mjs"
  )
    rmSync(here);
}

export interface Brought {
  lock: Lock;
  manifest: Manifest;
  files: Files;
  notes: string[];
  skills: string[];
}

/** Everything of Livery in the project but the source of the style: the command, the skills, the section in AGENTS.md. */
export function settle(root: string, lock: Lock, files: Files): Brought {
  const manifest = manifestIn(files);
  write(root, paths.lock, lock);
  writeIgnore(root);
  keepTool(root);
  const skills = writeSkills(root, lock, manifest, textIn(files, "RULES.md"));
  return { lock, manifest, files, notes: writeNote(root, lock, manifest), skills };
}

export interface Wish {
  store: Store;
  release: StyleRelease & { id: string };
  /** The folder for it. */
  to?: string | undefined;
  replaces?: string[];
  old?: string;
  /** The project has no interface yet. */
  isNew?: boolean;
}

/** Copies a style into the project and writes down what was copied. */
export async function bring(
  root: string,
  { store, release, to, replaces, old, isNew }: Wish,
): Promise<Brought> {
  const { id, version } = release;
  const files = await store.files(id, version, release.sha256 || undefined);
  const before = readLock(root);
  const source = before?.source ?? sourceOf(root);
  const base = source[0] === "src" ? "src/" : "";
  const path = (to ?? `${base}${id}`).split(sep).join("/").replace(/\/$/, "");
  const target = resolve(root, path);
  if (relative(root, target).startsWith("..") || target === resolve(root))
    throw new UserError(`${path} is not a folder inside the project.`);
  if (existsSync(target))
    throw new UserError(
      `${path} exists. Remove it first, or name another folder with --to. Nothing was changed.`,
    );
  const copied = [...files].filter(([one]) => isCopied(one));
  for (const [one, data] of copied) write(root, `${path}/${one}`, data);
  const lock: Lock = {
    livery: content.version,
    origin: store.origin,
    style: id,
    version,
    spec: release.spec,
    sha256: release.sha256,
    path,
    source,
    replaces: replaces ?? [],
    ...(old && { old }),
    ...(isNew && { new: true }),
    files: Object.fromEntries(copied.map(([one, data]) => [one, sha256(data)])),
  };
  const brought = settle(root, lock, files);
  // The guides read the example of the style, also when the site cannot be reached later.
  await referenceOf(root, lock, store);
  return brought;
}

/** The folder with everything of a style, also its example and the pictures of it, for reading. */
export async function referenceOf(root: string, lock: Lock, store: Store): Promise<string> {
  const path = `${paths.cache}/${lock.style}-${lock.version}`;
  if (!existsSync(join(root, path, "example"))) {
    const files = await store.files(lock.style, lock.version, lock.sha256 || undefined);
    for (const [one, data] of files) write(root, `${path}/${one}`, data);
    writeIgnore(root);
  }
  return path;
}

/** What an older version of the command wrote down about the style of a project. */
export function legacyOf(root: string): { style: string; path: string } | undefined {
  const path = join(root, "livery.json");
  if (!existsSync(path)) return undefined;
  const { style, path: at } = readJson<{ style?: string; path?: string }>(path);
  return style && at && existsSync(join(root, at)) ? { style, path: at } : undefined;
}

export const whereSkill = (name: string) => `.claude/skills/${name}/SKILL.md`;
