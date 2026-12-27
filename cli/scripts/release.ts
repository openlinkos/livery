import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { pack, sha256 } from "../src/archive.ts";
import { filesOf } from "../src/store.ts";
import type { Manifest } from "../src/styles.ts";
import { keptAt, recorded, recordPath, stylesHere, tagOf } from "./releases.ts";

/**
 * Releases what has a new version: writes its hash into releases.json, keeps the one file of the command, and
 * prints the tags to create on the commit that brings this into main. From then on the version cannot change.
 *
 *   pnpm --filter ./cli run build && pnpm --filter ./cli run release
 */
const root = fileURLToPath(new URL("../..", import.meta.url));
const record = recorded();
const tags: string[] = [];

for (const id of stylesHere()) {
  const files = filesOf(`${root}/styles/${id}`);
  const { version } = JSON.parse(files.get("style.json")?.toString("utf8") ?? "{}") as Manifest;
  const hash = sha256(pack(files));
  record.styles[id] ??= {};
  const before = record.styles[id][version];
  if (before === hash) continue;
  if (before)
    throw new Error(
      `${id} was changed since ${version} was released. Raise the version in styles/${id}/style.json and write into its CHANGES.md what changed.`,
    );
  record.styles[id][version] = hash;
  tags.push(tagOf(id, version));
}

const { version } = JSON.parse(readFileSync(`${root}/cli/package.json`, "utf8")) as {
  version: string;
};
if (!(version in record.livery)) {
  const built = `${root}/cli/dist/livery.mjs`;
  if (!existsSync(built)) throw new Error("Build it first: pnpm --filter ./cli run build");
  const data = readFileSync(built);
  record.livery[version] = sha256(data);
  mkdirSync(dirname(keptAt(version)), { recursive: true });
  writeFileSync(keptAt(version), gzipSync(data, { level: 9 }));
  tags.push(tagOf("livery", version));
}
writeFileSync(recordPath, `${JSON.stringify(record, null, 2)}\n`);
console.log(
  tags.length === 0
    ? "Every version here was released before."
    : `Commit cli/releases.json and cli/releases. When the commit is in main, create these tags on it and push them:\n${tags.map((one) => `  git tag ${one}`).join("\n")}`,
);
