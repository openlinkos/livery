// The package manager of the project. Everything here that installs asks a registry: the one that the
// project, the person or the machine has set, as with every other package.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { above, type Project, readJson } from "./project.ts";
import { Stop } from "./result.ts";

const managers = {
  pnpm: { lock: ["pnpm-lock.yaml"], add: "add", dev: "--save-dev", exec: "pnpm exec" },
  yarn: { lock: ["yarn.lock"], add: "add", dev: "--dev", exec: "yarn" },
  bun: { lock: ["bun.lock", "bun.lockb"], add: "add", dev: "--dev", exec: "bunx" },
  npm: { lock: ["package-lock.json"], add: "install", dev: "--save-dev", exec: "npx" },
} as const;
type Name = keyof typeof managers;
const names = Object.keys(managers) as Name[];

export interface PackageManager {
  readonly name: Name;
  /** Where the lock file is, or will be. */
  readonly lock: string;
  /** How a command of a package is called: `npx livery`. */
  readonly exec: string;
}

/** By what the project says, then by its lock file, then by who has called this command. */
export function managerOf(root: string): PackageManager {
  const found = (name: Name, folder: string): PackageManager => {
    const { lock, exec } = managers[name];
    const there = lock.find((file) => existsSync(join(folder, file)));
    return { name, exec, lock: join(folder, there ?? lock[0]) };
  };
  for (let at = root; ; at = dirname(at)) {
    const file = join(at, "package.json");
    const said = existsSync(file) && String(readJson(file).packageManager ?? "").split("@")[0];
    const name = names.find(
      (one) => one === said || managers[one].lock.some((lock) => existsSync(join(at, lock))),
    );
    if (name) return found(name, at);
    // What lies above the repository is not about this project.
    if (existsSync(join(at, ".git")) || dirname(at) === at) break;
  }
  const caller = process.env.npm_config_user_agent?.split("/")[0];
  return found(names.find((name) => name === caller) ?? "npm", root);
}

const run = (command: string, args: readonly string[], cwd: string) =>
  new Promise<{ readonly status: number | null; readonly said: string }>((done) => {
    // On Windows the command is a script, which only a shell can start.
    const shell = process.platform === "win32";
    const child = spawn(command, args, { cwd, shell, stdio: ["ignore", "pipe", "pipe"] });
    let said = "";
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding("utf8").on("data", (text) => {
        said += text;
      });
    }
    child.on("error", (error) => done({ status: null, said: String(error) }));
    child.on("close", (status) => done({ status, said }));
  });

/** What went wrong, for somebody who has not seen what the package manager wrote. */
function reasonIn(manager: string, said: string, packages: readonly string[]): string {
  const registry = /https?:\/\/[^\s"']+/.exec(said)?.[0];
  const from = registry ? ` at ${new URL(registry).origin}` : "";
  const named = packages.filter(
    (name) => said.includes(name) || said.includes(name.replace("/", "%2f")),
  );
  const which = (named.length > 0 ? named : packages).join(", ");
  if (/E404|FETCH_404|404 Not Found|404\b.*Not Found|not found.*404|status code 404/i.test(said)) {
    return `the registry has no ${which}${from}.
The packages of Livery are not on npm before the first release. When they are in another registry, name
it in .npmrc: @openlinkos:registry=https://…`;
  }
  if (/NO_MATURE_MATCHING_VERSION|minimumReleaseAge|with a date before/i.test(said))
    return `${which} came out so lately that ${manager} does not take it yet.
The project or this machine asks for a version of some age. Wait, or make an exception for @openlinkos/*.`;
  if (/ETARGET|NO_MATCHING_VERSION|No matching version|No version matching/i.test(said))
    return `the registry has no such version of ${which}${from}.`;
  if (
    /ENOTFOUND|ECONNREFUSED|EAI_AGAIN|ETIMEDOUT|ECONNRESET|META_FETCH_FAIL|ConnectionRefused/i.test(
      said,
    )
  )
    return `the registry does not answer${from}.`;
  if (/ERESOLVE|PEER_DEP|unable to resolve dependency tree/i.test(said))
    return "the packages do not fit with what the project has.";
  return "the package manager did not finish.";
}

const lastLines = (said: string) =>
  said
    .split("\n")
    .filter((line) => line.trim() !== "")
    .slice(-12)
    .map((line) => `  ${line}\n`)
    .join("");

/** Runs the package manager. When it fails, package.json and the lock file are as before. */
async function asking(
  { root }: Project,
  manager: PackageManager,
  args: readonly string[],
  packages: readonly string[],
): Promise<void> {
  const before = kept([join(root, "package.json"), manager.lock]);
  const { status, said } = await run(manager.name, args, root);
  if (status === 0) return;
  before.restore();
  const command = [manager.name, ...args].join(" ");
  throw new Stop(
    `${reasonIn(manager.name, said, packages)}\n\n${command}\n${lastLines(said)}`.trimEnd(),
  );
}

export const add = (
  project: Project,
  manager: PackageManager,
  packages: readonly string[],
  { dev = false } = {},
) => {
  const { add: verb, dev: flag } = managers[manager.name];
  const plain = packages.map((name) => name.replace(/(?<=.)@.*$/, ""));
  return asking(project, manager, [verb, ...(dev ? [flag] : []), ...packages], plain);
};

/** Installs what package.json says, after it was changed. */
export function install(project: Project, manager: PackageManager, changed: readonly string[]) {
  // In CI some of them refuse to write the lock file unless they are told to.
  const free = {
    pnpm: ["--no-frozen-lockfile"],
    yarn: above(project.root, ".yarnrc.yml") ? ["--no-immutable"] : [],
    npm: [],
    bun: [],
  }[manager.name];
  return asking(project, manager, ["install", ...free], changed);
}

/** Asks for one answer about a package, such as its newest version. */
export async function view(
  { root }: Project,
  manager: PackageManager,
  name: string,
  field: string,
): Promise<string> {
  // Yarn has a command of its own for this, and Bun knows only the newest version. npm reads the same
  // .npmrc, and comes with Node.
  const command = manager.name === "pnpm" ? "pnpm" : "npm";
  const { status, said } = await run(command, ["view", name, field, "--json"], root);
  const start = said.search(/^["[{]/m);
  if (status !== 0 || start < 0)
    throw new Stop(
      `${reasonIn(command, said, [name])}\n\n${command} view ${name}\n${lastLines(said)}`.trimEnd(),
    );
  const answer = JSON.parse(said.slice(start)) as string | string[];
  return typeof answer === "string" ? answer : (answer.at(-1) ?? "");
}

/** The text of files, to write it again when something goes wrong. */
export function kept(files: readonly string[]) {
  const before = files.map(
    (file) => [file, existsSync(file) ? readFileSync(file) : undefined] as const,
  );
  return {
    restore: () => {
      for (const [file, content] of before) {
        if (content) writeFileSync(file, content);
        else rmSync(file, { force: true });
      }
    },
  };
}

/** Puts the tarball of a version into a folder, without installing it. */
export async function fetchPackage(
  { root }: Project,
  name: string,
  version: string,
  folder: string,
) {
  // npm comes with Node and reads the same .npmrc as the others.
  const args = ["pack", `${name}@${version}`, "--pack-destination", folder];
  const { status, said } = await run("npm", args, root);
  if (status !== 0)
    throw new Stop(
      `${reasonIn("npm", said, [name])}\n\nnpm ${args.join(" ")}\n${lastLines(said)}`.trimEnd(),
    );
}
