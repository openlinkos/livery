// What a project looks like from outside: its folder, its packages, its files, and what it says in
// livery.json. Reads only.
import { spawnSync } from "node:child_process";
import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { exitCode, Stop } from "./result.ts";

type Ranges = Readonly<Record<string, string>>;
const kinds = ["dependencies", "devDependencies"] as const;

export interface Manifest {
  readonly name?: string;
  readonly version?: string;
  readonly packageManager?: string;
  readonly dependencies?: Ranges;
  readonly devDependencies?: Ranges;
  readonly peerDependencies?: Ranges;
}

/** A page to take pictures of. */
export interface PageOfProject {
  /** What its pictures are called. */
  readonly name: string;
  readonly path: string;
  /** A selector of Playwright that is there once the page is ready. */
  readonly ready?: string;
}

/** What `livery.json` says. Every part of it can be left out. */
export interface Settings {
  readonly pages: readonly PageOfProject[];
  /** The folders that `livery check` reads when it is told none. */
  readonly check: readonly string[];
  /** Folders with components of the project's own, which may have elements and classes. */
  readonly own: readonly string[];
  readonly widths: readonly number[];
  /** How the product is started for the pictures. Not needed for a project with Vite and no server. */
  readonly serve?: { readonly command?: string; readonly url: string };
  /** A file with cookies and storage that Playwright has kept, for pages behind a sign-in. */
  readonly session?: string;
}

export interface Project {
  readonly root: string;
  readonly manifest: Manifest;
  readonly settings: Settings;
}

export const settingsFile = "livery.json";
export const livery = "@openlinkos/livery";

export const readJson = (file: string) => JSON.parse(readFileSync(file, "utf8"));

/** The closest folder with this file, from here to the top. */
export function above(folder: string, name: string): string | undefined {
  for (let at = resolve(folder); ; at = dirname(at)) {
    if (existsSync(join(at, name))) return at;
    if (dirname(at) === at) return undefined;
  }
}

export function openProject(folder: string): Project {
  const root = above(folder, "package.json");
  if (!root) throw new Stop("there is no package.json here or above", exitCode.usage);
  return { root, manifest: readJson(join(root, "package.json")), settings: readSettings(root) };
}

export function readSettings(root: string): Settings {
  const file = join(root, settingsFile);
  const nothing = { pages: [], check: [], own: [], widths: [1440, 390] };
  if (!existsSync(file)) return nothing;
  let given: Record<string, unknown>;
  try {
    given = readJson(file);
  } catch (error) {
    throw new Stop(`${settingsFile}: ${(error as Error).message}`, exitCode.usage);
  }
  const { pages = [], serve, ...rest } = given as Partial<Settings>;
  const known = new Set(["pages", "check", "own", "widths", "serve", "session", "$schema"]);
  const strange = Object.keys(given).filter((key) => !known.has(key));
  if (strange.length > 0)
    throw new Stop(`${settingsFile} has "${strange[0]}", which is unknown`, exitCode.usage);
  if (serve && typeof serve.url !== "string")
    throw new Stop(`${settingsFile}: "serve" has to have the "url" of the product`, exitCode.usage);
  return {
    ...nothing,
    ...rest,
    ...(serve && { serve }),
    pages: pages.map((page: string | Partial<PageOfProject>) => pageFrom(page)),
  };
}

/** `/machines/web-1` is called `machines-web-1`. */
export function pageFrom(given: string | Partial<PageOfProject>): PageOfProject {
  const { path, name, ready } = typeof given === "string" ? { path: given } : given;
  if (typeof path !== "string" || !/^(\/|https?:)/.test(path)) {
    const what = `${settingsFile}: a page is an address such as "/machines", or has one as "path"`;
    throw new Stop(what, exitCode.usage);
  }
  const plain = path.replace(/^https?:\/\/[^/]*/, "").replace(/[^\w.]+/g, "-");
  return { path, name: name ?? (plain.replace(/^-|-$/g, "") || "home"), ...(ready && { ready }) };
}

/** Where the project asks for a package, and for which version. */
export function wanted(
  { manifest }: Pick<Project, "manifest">,
  name: string,
): { readonly kind: (typeof kinds)[number]; readonly range: string } | undefined {
  for (const kind of kinds) {
    const range = manifest[kind]?.[name];
    if (range !== undefined) return { kind, range };
  }
  return undefined;
}

const styleName = /^(?:@[\w.-]+\/)?livery-style-([\w.-]+)$/;
export const isStyle = (name: string) => styleName.test(name);
/** `nacre` is `@openlinkos/livery-style-nacre`. A whole name stays as it is. */
export const styleFrom = (given: string) =>
  given.includes("/") || given.startsWith("livery-style-") ? given : `${livery}-style-${given}`;
/** `nacre` for `@openlinkos/livery-style-nacre`. */
export const shortName = (style: string) => styleName.exec(style)?.[1] ?? style;

export const packagesOf = ({ manifest }: Pick<Project, "manifest">): readonly string[] =>
  kinds.flatMap((kind) => Object.keys(manifest[kind] ?? {}));

/**
 * The folder of a package that is installed, found as Node finds it. Without asking for its entry: a
 * package need not say where its package.json is, and one that only has style sheets has no entry.
 */
export function installed(root: string, name: string): string | undefined {
  for (let at = root; ; at = dirname(at)) {
    const folder = join(at, "node_modules", name);
    if (existsSync(join(folder, "package.json"))) return folder;
    if (dirname(at) === at) return undefined;
  }
}

export const versionOf = (root: string, name: string): string | undefined => {
  const folder = installed(root, name);
  return folder && readJson(join(folder, "package.json")).version;
};

const notOurs = /(^|\/)(node_modules|dist|build|coverage|\.[^/]+)(\/|$)/;

/** The files of the project as Git sees them, or all that are not in a folder for what is built. */
export function filesOf(root: string, ends: RegExp): readonly string[] {
  const git = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 2 ** 28,
  });
  const all =
    git.status === 0
      ? git.stdout.split("\0")
      : globSync("**/*", { cwd: root, exclude: (name) => notOurs.test(name) }).map(slashes);
  return all
    .filter((file) => ends.test(file) && !notOurs.test(file) && existsSync(join(root, file)))
    .sort();
}

/** Paths are written in one way everywhere, so that they mean the same on every system. */
export const slashes = (path: string) => (sep === posix.sep ? path : path.replaceAll(sep, "/"));
export const fromRoot = (root: string, file: string) => slashes(relative(root, file)) || ".";

/** The name of a style package in quotation marks, with what is imported from it. */
const styleImport = /(["'])((?:@[\w.-]+\/)?livery-style-[\w.-]+)((?:\/[\w./-]+)?)\1/g;

export interface Naming {
  readonly file: string;
  /** Every style that the file names. */
  readonly styles: readonly string[];
}

const code = /\.([cm]?[jt]sx?|css|scss|sass|less|html|vue|svelte|astro|mdx)$/;

/** The files that name a style. There should be one. */
export function filesNamingAStyle(root: string): readonly Naming[] {
  return filesOf(root, code).flatMap((file) => {
    const text = readFileSync(join(root, file), "utf8");
    if (!text.includes("livery-style-")) return [];
    const styles = [...text.matchAll(styleImport)].map(([, , name = ""]) => name);
    return styles.length > 0 ? [{ file, styles: [...new Set(styles)] }] : [];
  });
}

/** The same code with another style, and nothing else changed. */
export const withStyle = (text: string, from: string, to: string) =>
  text.replaceAll(styleImport, (whole, quote, name, path) =>
    name === from ? `${quote}${to}${path}${quote}` : whole,
  );

/** The style that the project wears. */
export function wornStyle(project: Project, naming = filesNamingAStyle(project.root)): string {
  const styles = [...new Set(naming.flatMap(({ styles }) => styles))];
  const [style, other] = styles;
  if (style === undefined) {
    throw new Stop("no file of this project names a style. `livery init` writes one that does");
  }
  if (other !== undefined) {
    const files = naming.map(({ file, styles }) => `  ${file}: ${styles.join(", ")}`);
    throw new Stop(`the project names more than one style:\n${files.join("\n")}`);
  }
  return style;
}
