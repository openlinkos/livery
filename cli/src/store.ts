import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { type Files, pack, sha256, unpack } from "./archive.ts";
import { content, isBuilt } from "./content.ts";
import { UserError } from "./say.ts";
import type { Manifest } from "./styles.ts";

export interface Release {
  /** A version that ends with -dev was made from a branch and changes. Every other one stays as it is. */
  version: string;
  /** Below the origin. */
  address: string;
  sha256: string;
  bytes: number;
  /** When a command was changed last. One in the making keeps its version and its address, so only this tells. */
  changed?: string;
}
export interface StyleRelease extends Release {
  name: string;
  summary: string;
  spec: number;
}
/** What /v/index.json holds, the newest first. */
export interface Index {
  livery: Release[];
  styles: Record<string, StyleRelease[]>;
}

export const isDev = (version: string) => version.endsWith("-dev");
/** The newest version that stays as it is, or the one in the making when there is no other. */
export const newest = <One extends Release>(releases: One[] = []) =>
  releases.find((one) => !isDev(one.version)) ?? releases[0];

/** Below nought when the first version is the older one. */
export function order(one: string, other: string): number {
  const parts = (version: string) => (/^\d+\.\d+\.\d+/.exec(version)?.[0] ?? "0").split(".");
  const [a, b] = [parts(one).map(Number), parts(other).map(Number)];
  for (let at = 0; at < 3; at++) {
    const more = (a[at] ?? 0) - (b[at] ?? 0);
    if (more !== 0) return more;
  }
  return Number(isDev(other)) - Number(isDev(one));
}

const left = new Set(["node_modules", "audit", "AUDIT.md"]);
/** The files of a style as they are handed on: without its audit, which speaks of this repository. */
export const isHandedOn = (path: string) =>
  !left.has(path.split("/")[0] ?? "") && !/(^|\/)\./.test(path);
/** The part of them that is copied into a project. The rest is there to be read. */
export const isCopied = (path: string) => !/^(example\/|package\.json$)/.test(path);

export function filesOf(folder: string): Files {
  const files: Files = new Map();
  for (const name of readdirSync(folder, { recursive: true, encoding: "utf8" })) {
    const path = name.split(sep).join("/");
    if (isHandedOn(path) && statSync(join(folder, name)).isFile())
      files.set(path, readFileSync(join(folder, name)));
  }
  return files;
}

export interface Store {
  /** Where it is, as it is written into the lock file. */
  origin: string;
  /** Within so many milliseconds, or not at all. */
  index: (within?: number) => Promise<Index>;
  files: (style: string, version: string, hash?: string) => Promise<Files>;
  tool: (release: Release) => Promise<Buffer>;
}

/** The styles of the clone that the command runs from. */
function repository(): Store {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const folders = readdirSync(join(root, "styles")).filter((name) =>
    existsSync(join(root, "styles", name, "style.json")),
  );
  const made = new Map<string, Files>();
  const files = (id: string) => {
    const known = made.get(id) ?? filesOf(join(root, "styles", id));
    made.set(id, known);
    return known;
  };
  const manifest = (id: string) =>
    JSON.parse(files(id).get("style.json")?.toString("utf8") ?? "") as Manifest;
  return {
    origin: content.origin,
    index: async () => ({
      livery: [{ version: `${content.version}-dev`, address: "", sha256: "", bytes: 0 }],
      styles: Object.fromEntries(
        folders.map((id) => {
          const { name, summary, spec, version } = manifest(id);
          const data = pack(files(id));
          const release = { version: `${version}-dev`, address: "", sha256: sha256(data) };
          return [id, [{ ...release, bytes: data.length, name, summary, spec }]];
        }),
      ),
    }),
    files: async (id, version) => {
      if (!folders.includes(id) || `${manifest(id).version}-dev` !== version)
        throw new UserError(
          `${id} ${version} is not in this clone. Take it from the site with --from ${content.origin}.`,
        );
      return files(id);
    },
    tool: async () => {
      throw new UserError(
        "A clone has no single file. Build it with: pnpm --filter ./cli run build",
      );
    },
  };
}

async function get(address: string, within?: number): Promise<Buffer> {
  let answer: Response;
  try {
    answer = await fetch(address, {
      headers: { "user-agent": `livery/${content.version}` },
      signal: within ? AbortSignal.timeout(within) : null,
    });
  } catch (error) {
    const { cause } = error as Error & { cause?: { code?: string } };
    throw new UserError(
      `${address} could not be reached${cause?.code ? ` (${cause.code})` : ""}. Is this machine allowed to open it?`,
    );
  }
  if (!answer.ok) throw new UserError(`${address} answers with ${answer.status}.`);
  return Buffer.from(await answer.arrayBuffer());
}

/** The styles that the site serves. What was fetched is kept in `cache`. */
function site(origin: string, cache?: string): Store {
  let known: Promise<Index> | undefined;
  const index = (within?: number) => {
    known ??= get(`${origin}/v/index.json`, within).then((data) =>
      JSON.parse(data.toString("utf8")),
    );
    return known;
  };
  const checked = (data: Buffer, release: Release) => {
    if (sha256(data) !== release.sha256)
      throw new UserError(
        `${origin}${release.address} is not what the index says: its SHA-256 is ${sha256(data)} and should be ${release.sha256}. Nothing was changed.`,
      );
    return data;
  };
  return {
    origin,
    index,
    files: async (id, version, hash) => {
      const kept = cache && join(cache, `${id}-${version}.tgz`);
      if (kept && existsSync(kept)) {
        const data = readFileSync(kept);
        if (hash ? sha256(data) === hash : !isDev(version)) return unpack(data);
      }
      const all = (await index()).styles[id];
      const release = all?.find((one) => one.version === version);
      if (!release)
        throw new UserError(
          `${origin} has no ${id} ${version}. It has: ${all?.map((one) => one.version).join(", ") || Object.keys((await index()).styles).join(", ")}.`,
        );
      if (hash && release.sha256 !== hash)
        throw new UserError(
          `${id} ${version} is not the one any more that this project was given. A version with -dev changes. Take a released one.`,
        );
      const data = checked(await get(origin + release.address), release);
      if (kept) {
        mkdirSync(dirname(kept), { recursive: true });
        writeFileSync(kept, data);
      }
      return unpack(data);
    },
    tool: async (release) => checked(await get(origin + release.address), release),
  };
}

/** From where the styles come: an address that was named, the clone, or the site. */
export function storeOf(from?: string, cache?: string): Store {
  const named = from ?? process.env.LIVERY_FROM;
  if (named) {
    const origin = named.replace(/\/+$/, "");
    if (!/^https?:\/\//.test(origin))
      throw new UserError(`--from needs an address such as ${content.origin}, and not ${named}.`);
    return site(origin, cache);
  }
  return isBuilt ? site(content.origin, cache) : repository();
}
