import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { readJson, skipped, sources, withoutComments } from "./files.ts";
import { count, UserError } from "./say.ts";

/** Everything of Livery in a project but the style itself. */
export const folder = ".livery";
export const paths = {
  lock: `${folder}/lock.json`,
  tool: `${folder}/livery.mjs`,
  /** What the project tells the command: how it starts, states that are hard to reach, exceptions. */
  project: `${folder}/project.json`,
  /** What a change of style left out, and why. The next change reads it. */
  dropped: `${folder}/dropped.json`,
  /** The record of the interface before a change of style. */
  record: `${folder}/record`,
  /** Pictures and reports. Not kept in Git, like the cache. */
  out: `${folder}/out`,
  cache: `${folder}/cache`,
};
/** How the command is called in a project, for every text that names it. */
export const self = `node ${paths.tool}`;

export interface Lock {
  /** The version of the command. */
  livery: string;
  origin: string;
  style: string;
  version: string;
  spec: number;
  /** The SHA-256 of the archive that the style came in. */
  sha256: string;
  /** The folder of the style in the project. */
  path: string;
  /** The folders in which the project keeps its interface. */
  source: string[];
  /** Texts that only the old interface has: import paths, prefixes of classes, names of values, packages. */
  replaces: string[];
  /** The folder of the old style. It is there until the last page has changed. */
  old?: string;
  /** The project had no interface when the style came, so nothing can be lost and nothing has to be recorded. */
  new?: true;
  /** The SHA-256 of every file as it was copied. */
  files: Record<string, string>;
}

/** The name of something to press or of a field to fill in, the second or third of that name, or a key. */
export type Step =
  | string
  | { press: string; number?: number }
  | { fill: string; with: string; number?: number }
  | { key: string };

export interface State {
  name: string;
  /** The address below the start of the application. */
  at: string;
  steps?: Step[];
  /** The only width at which this state exists. */
  only?: "phone" | "desktop";
}

export interface Exception {
  rule: string;
  /** Words that the place, the element or the measured text contains. */
  where: string;
  reason: string;
}

/** A page that shows parts of the interface side by side, and that nobody works on. */
export interface Samples {
  /** Its address below the start of the application. */
  at: string;
  reason: string;
}

export interface ProjectFile {
  /** Where the application runs, when it is running already. */
  url?: string;
  /** The command that starts it. */
  start?: string;
  states?: State[];
  /** Addresses that are not opened. */
  skip?: string[];
  /** The page on which one signs in, and what is filled in and pressed there. */
  signIn?: { at: string; steps: Step[] };
  /**
   * Requests that only read although they are none with GET, such as "POST /api/search", and sockets that a page
   * needs to show its data, such as "WebSocket /live". Everything else of that kind is kept from the server.
   */
  reads?: string[];
  /**
   * Requests with GET that change something all the same, such as "GET /api/machines/:one/users" when the server
   * runs a command for it. Nothing in the request says so, and without a name here they reach the server.
   */
  writes?: string[];
  exceptions?: Exception[];
  /** Pages of samples. What holds for a page as a whole, such as one main action, does not hold there. */
  samples?: Samples[];
  /** Which recipe a page is, by its address, when the command takes it for another. */
  kinds?: Record<string, string>;
}

export const readLock = (root: string): Lock | undefined =>
  existsSync(join(root, paths.lock)) ? readJson<Lock>(join(root, paths.lock)) : undefined;

export function lockOf(root: string): Lock {
  const lock = readLock(root);
  if (!lock)
    throw new UserError(
      `There is no ${paths.lock} in ${root}. Run this in the root of a project that has a Livery style, or bring one in: livery use <style>.`,
    );
  return lock;
}

export const readProject = (root: string): ProjectFile =>
  existsSync(join(root, paths.project)) ? readJson<ProjectFile>(join(root, paths.project)) : {};

export function write(root: string, path: string, value: unknown) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    typeof value === "string" || Buffer.isBuffer(value)
      ? value
      : `${JSON.stringify(value, null, 2)}\n`,
  );
}

export interface Package {
  name?: string;
  packageManager?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}
export const packageOf = (root: string): Package | undefined =>
  existsSync(join(root, "package.json"))
    ? readJson<Package>(join(root, "package.json"))
    : undefined;

/** What installs the packages of the project, from the lock file beside it or above it. */
export function managerOf(root: string): "npm" | "pnpm" | "yarn" | "bun" {
  const said = packageOf(root)?.packageManager?.split("@")[0];
  if (said === "npm" || said === "pnpm" || said === "yarn" || said === "bun") return said;
  const files = {
    "pnpm-lock.yaml": "pnpm",
    "yarn.lock": "yarn",
    "bun.lock": "bun",
    "bun.lockb": "bun",
    "package-lock.json": "npm",
  } as const;
  for (let at = resolve(root); ; at = dirname(at)) {
    for (const [file, name] of Object.entries(files)) if (existsSync(join(at, file))) return name;
    if (dirname(at) === at || existsSync(join(at, ".git"))) return "npm";
  }
}

/** Packages that draw an interface. They tell what the project is built with now. */
const kits: [string, RegExp][] = [
  [
    "Tailwind CSS",
    /^(@tailwindcss\/.+|tailwindcss|tailwind-merge|tailwindcss-animate|tw-animate-css)$/,
  ],
  ["MUI", /^@mui\/(material|joy|lab|system|icons-material|x-.+)$/],
  ["Ant Design", /^(antd|@ant-design\/.+)$/],
  ["Chakra UI", /^@chakra-ui\/.+$/],
  ["Mantine", /^@mantine\/.+$/],
  ["Bootstrap", /^(bootstrap|react-bootstrap|reactstrap)$/],
  ["Radix UI", /^(radix-ui|@radix-ui\/.+)$/],
  ["Fluent UI", /^@fluentui\/.+$/],
  ["Headless UI", /^@headlessui\/.+$/],
  ["styled-components", /^styled-components$/],
  ["Emotion", /^@emotion\/.+$/],
];

export interface Interface {
  /** `none`: nothing is drawn yet. `starter`: only what a template brings along. */
  is: "none" | "starter" | "there";
  /** Files that draw something, without tests. */
  files: string[];
  kits: string[];
  packages: string[];
}

const isTest = /(^|\/)(tests?|__tests__|e2e|stories|cypress)\/|\.(test|spec|stories)\.\w+$/;

/** Whether somebody has built an interface here, and with what. */
export function interfaceOf(root: string, source: string[], without: string[]): Interface {
  const drawn = sources(root, source, without)
    .filter((one) => /\.(tsx|jsx|vue|svelte)$/.test(one.path) && !isTest.test(one.path))
    .map((one) => ({
      path: one.path,
      parts: (withoutComments(one.text).match(/<[A-Za-z][\w.]*(?=[\s/>])/g) ?? []).length,
    }))
    // The file that only starts the application has two or three tags.
    .filter((one) => one.parts > 3);
  const parts = drawn.reduce((all, one) => all + one.parts, 0);
  const { dependencies, devDependencies } = packageOf(root) ?? {};
  const packages = Object.keys({ ...dependencies, ...devDependencies });
  const found = kits
    .map(([name, pattern]) => [name, packages.filter((one) => pattern.test(one))] as const)
    .filter(([, names]) => names.length > 0);
  return {
    is: drawn.length === 0 ? "none" : drawn.length < 4 && parts < 150 ? "starter" : "there",
    files: drawn.map((one) => one.path),
    kits: found.map(([name]) => name),
    packages: found.flatMap(([, names]) => names),
  };
}

/** The folders with the interface: `src`, or what the frameworks use without one. */
export function sourceOf(root: string): string[] {
  if (existsSync(join(root, "src"))) return ["src"];
  const found = ["app", "pages", "components", "views", "client"].filter((one) =>
    existsSync(join(root, one)),
  );
  return found.length > 0 ? found : ["."];
}

/** What the project has for the framework that a style needs, or what is missing. */
export function frameworkOf(root: string): { react: boolean; other?: string } {
  const { dependencies, devDependencies, peerDependencies } = packageOf(root) ?? {};
  const all = { ...dependencies, ...devDependencies, ...peerDependencies };
  const other = { vue: "Vue", svelte: "Svelte", "@angular/core": "Angular", "solid-js": "Solid" };
  const name = Object.entries(other).find(([one]) => one in all)?.[1];
  return { react: "react" in all, ...(name && { other: name }) };
}

/** The folders below this one that have a package.json, at most three levels down, and first those with React. */
export function packagesBelow(root: string): { path: string; react: boolean }[] {
  const found: { path: string; react: boolean }[] = [];
  const walk = (folder: string, levels: number) => {
    let inside: string[] = [];
    try {
      inside = readdirSync(join(root, folder), { withFileTypes: true })
        .filter((one) => one.isDirectory() && !skipped.test(one.name))
        .map((one) => (folder ? `${folder}/${one.name}` : one.name));
    } catch {
      // A folder that may not be read has nothing for this project.
    }
    for (const path of inside.sort()) {
      if (existsSync(join(root, path, "package.json"))) {
        let react = false;
        try {
          react = frameworkOf(join(root, path)).react;
        } catch {
          // It cannot be read. It is named all the same.
        }
        found.push({ path, react });
      }
      if (levels > 1) walk(path, levels - 1);
    }
  };
  walk("", 3);
  return [...found.filter((one) => one.react), ...found.filter((one) => !one.react)];
}

/** Only what somebody else needs goes into Git. Pictures and what can be made again stay out, whatever it is called. */
export function writeIgnore(root: string) {
  const path = `${folder}/.gitignore`;
  const wanted = `${["*", ...["/.gitignore", "/livery.mjs", "/lock.json", "/project.json", "/dropped.json", "/record/", "/record/*.json"].map((one) => `!${one}`)].join("\n")}\n`;
  if (!existsSync(join(root, path)) || readFileSync(join(root, path), "utf8") !== wanted)
    write(root, path, wanted);
}

/** What an earlier version of the command let into Git, and how it gets out again. */
export function keptInVain(root: string): string | undefined {
  const { status, stdout } = spawnSync(
    "git",
    ["ls-files", "--cached", "--ignored", "--exclude-standard", "--", folder],
    { cwd: root, encoding: "utf8", timeout: 20_000 },
  );
  const files = status === 0 ? stdout.split("\n").filter(Boolean).length : 0;
  return files > 0
    ? `Git keeps ${count(files, "file")} of ${folder} that can be made again, such as pictures. Take them out: git rm -r -q --cached ${folder} && git add ${folder}`
    : undefined;
}
