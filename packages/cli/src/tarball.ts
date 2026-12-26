// Reads a file out of a package as it lies in a registry, to know what a version says before it is
// installed.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

/** One file of a `.tgz`. A package has everything in the folder `package`. */
export function fileIn(tarball: string, name: string): string | undefined {
  const all = gunzipSync(readFileSync(tarball));
  const word = (start: number, length: number) =>
    all
      .subarray(start, start + length)
      .toString("utf8")
      .replace(/\0.*$/s, "");
  // Heads of 512 bytes, each with the contents behind it, filled up to the next 512.
  for (let at = 0; at + 512 <= all.length; ) {
    const path = word(at, 100);
    if (path === "") return undefined;
    const size = Number.parseInt(word(at + 124, 12).trim(), 8) || 0;
    if (path.replace(/^[^/]+\//, "") === name)
      return all.subarray(at + 512, at + 512 + size).toString("utf8");
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return undefined;
}

/** Fetches a package into a folder that is gone afterwards, and reads a file in it. */
export async function readFromRegistry(
  fetch: (folder: string) => Promise<void>,
  names: readonly string[],
): Promise<readonly (string | undefined)[]> {
  const folder = mkdtempSync(join(tmpdir(), "livery-"));
  try {
    await fetch(folder);
    const [tarball] = readdirSync(folder).filter((file) => file.endsWith(".tgz"));
    return names.map((name) => tarball && fileIn(join(folder, tarball), name));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
