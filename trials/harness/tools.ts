import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { managerOf } from "../../cli/src/project.ts";

/** The clone that the trials run from. */
export const repository = fileURLToPath(new URL("../..", import.meta.url));

export const readJson = <Value>(path: string): Value =>
  JSON.parse(readFileSync(path, "utf8")) as Value;
export function writeJson(path: string, value: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

export interface Ran {
  code: number;
  out: string;
  /** What it printed about its progress and its mistakes. */
  err: string;
}

/** Runs something in a folder and waits for its end. After `minutes` it is stopped, with everything it started. */
export const run = (
  folder: string,
  [command = "", ...words]: string[],
  { minutes = 10, env = {} }: { minutes?: number; env?: Record<string, string> } = {},
) =>
  new Promise<Ran>((done, failed) => {
    // A group of its own, so that a server that a test started is stopped as well.
    const child = spawn(command, words, {
      cwd: folder,
      env: { ...process.env, CI: "1", FORCE_COLOR: "0", ...env },
      stdio: ["ignore", "pipe", "pipe"],
      detached: true,
    });
    const said = { out: "", err: "" };
    child.stdout.on("data", (data) => {
      said.out += data;
    });
    child.stderr.on("data", (data) => {
      said.err += data;
    });
    const timer = setTimeout(() => {
      said.err += `\nStopped after ${minutes} minutes.`;
      try {
        if (child.pid) process.kill(-child.pid);
      } catch {
        child.kill();
      }
    }, minutes * 60_000);
    child.on("error", failed);
    child.on("close", (code) => {
      clearTimeout(timer);
      done({ code: code ?? 1, ...said });
    });
  });

export function git(folder: string, ...words: string[]): string {
  const { status, stdout, stderr } = spawnSync("git", words, {
    cwd: folder,
    encoding: "utf8",
    maxBuffer: 2 ** 28,
  });
  if (status !== 0) throw new Error(`git ${words[0]} in ${folder}: ${stderr.trim()}`);
  return stdout;
}

/** Makes a folder a project of its own, with one commit. */
export function commit(folder: string, words: string) {
  git(folder, "init", "--quiet", "--initial-branch", "main");
  git(folder, "config", "user.name", "trial");
  git(folder, "config", "user.email", "trial@example.invalid");
  git(folder, "add", "--all");
  git(folder, "commit", "--quiet", "--message", words);
}

/** Copies what Git keeps of a folder, and what it would keep. What is installed, built or drawn stays behind. */
export function copyKept(from: string, to: string) {
  const paths = git(from, "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ".")
    .split("\0")
    .filter((path) => path && existsSync(join(from, path)));
  for (const path of paths) cpSync(join(from, path), join(to, path));
}

/** Installs what the lock file names, or writes a new lock file when `frozen` is false. */
export function install(folder: string, frozen = true) {
  const manager = managerOf(folder);
  if (manager === "npm") return run(folder, ["npm", frozen ? "ci" : "install"]);
  return run(folder, [manager, "install", frozen ? "--frozen-lockfile" : "--no-frozen-lockfile"]);
}

/** The one file of the command, as this clone builds it. */
export function toolHere(): string {
  const path = join(repository, "cli/dist/livery.mjs");
  if (!existsSync(path))
    throw new Error("The command is not built. Build it with: pnpm --filter ./cli run build");
  return path;
}
