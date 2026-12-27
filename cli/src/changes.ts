import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { sha256 } from "./archive.ts";
import { referenceOf } from "./bring.ts";
import type { Lock } from "./project.ts";
import { count } from "./say.ts";
import type { Store } from "./store.ts";

export interface Changed {
  path: string;
  how: "added" | "removed" | "changed";
}

/** The files of the style that the project has changed in its copy, by the hashes in the lock file. */
export function changedIn(root: string, lock: Lock): Changed[] {
  const folder = join(root, lock.path);
  if (!existsSync(folder)) return [{ path: "", how: "removed" }];
  const there = new Set(
    readdirSync(folder, { recursive: true, encoding: "utf8" })
      .filter((path) => !/(^|[\\/])\./.test(path) && statSync(join(folder, path)).isFile())
      .map((path) => path.split(sep).join("/")),
  );
  return [...new Set([...Object.keys(lock.files), ...there])].sort().flatMap((path): Changed[] => {
    if (!there.has(path)) return [{ path, how: "removed" }];
    const before = lock.files[path];
    if (!before) return [{ path, how: "added" }];
    return sha256(readFileSync(join(folder, path))) === before ? [] : [{ path, how: "changed" }];
  });
}

/** The same with the lines that are different. */
export async function changesText(root: string, lock: Lock, store: Store): Promise<string> {
  const files = changedIn(root, lock);
  if (files.length === 0) return `${lock.path} is as ${lock.style} ${lock.version} was copied.`;
  const original = await referenceOf(root, lock, store).catch(() => undefined);
  const lines = files
    .filter((one) => one.how === "changed" && original)
    .map(({ path }) => {
      const { stdout } = spawnSync(
        "git",
        ["diff", "--no-index", "--no-color", "-U1", `${original}/${path}`, `${lock.path}/${path}`],
        { cwd: root, encoding: "utf8", timeout: 20_000 },
      );
      const from = (stdout ?? "").indexOf("\n@@");
      return `${lock.path}/${path}\n${from < 0 ? "  (the lines are shown when Git is installed)" : stdout.slice(from + 1).trimEnd()}`;
    });
  return [
    `${count(files.length, "file")} different from ${lock.style} ${lock.version}:`,
    ...files.map((one) => `  ${one.how.padEnd(8)}${one.path}`),
    ...(lines.length > 0 ? ["", ...lines] : []),
    ...(original ? [] : ["", "The original could not be fetched, so the lines are not shown."]),
  ].join("\n");
}
