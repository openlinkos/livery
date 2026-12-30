import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { type Files, pack, sha256, unpack } from "../src/archive.ts";
import {
  filesOf,
  type Index,
  isHandedOn,
  order,
  type Release,
  type StyleRelease,
} from "../src/store.ts";
import type { Manifest } from "../src/styles.ts";

/**
 * Everything below /v/ on the site: the command and the styles in each version that was released, and in the
 * one that is in the making. releases.json says which versions there are. A released version never changes:
 * a style is made again from this tree or from its tag in Git, and it has to come out with the same hash.
 */
const root = fileURLToPath(new URL("../..", import.meta.url));
export const recordPath = fileURLToPath(new URL("../releases.json", import.meta.url));

export interface Recorded {
  /** The SHA-256 of each version. */
  livery: Record<string, string>;
  styles: Record<string, Record<string, string>>;
}
export const recorded = (): Recorded => JSON.parse(readFileSync(recordPath, "utf8")) as Recorded;

/** The tag of a version: `style-ledger-v1.2.0` for a style, `livery-v1.0.0` for the command. */
export const tagOf = (id: string, version: string) =>
  id === "livery" ? `livery-v${version}` : `style-${id}-v${version}`;
/** The one file of a released version, packed. The packages that go into it change, so it cannot be made again. */
export const keptAt = (version: string) =>
  fileURLToPath(new URL(`../releases/livery-${version}.mjs.gz`, import.meta.url));

const manifestOf = (files: Files) =>
  JSON.parse(files.get("style.json")?.toString("utf8") ?? "{}") as Manifest;

/** The styles of this tree. One below version 1.0.0 is not finished and is handed to nobody. */
export const stylesHere = () =>
  readdirSync(`${root}/styles`).filter((id) => {
    const path = `${root}/styles/${id}/style.json`;
    if (!existsSync(path)) return false;
    return !(JSON.parse(readFileSync(path, "utf8")) as Manifest).version.startsWith("0.");
  });

function fromTag(id: string, version: string): Buffer {
  const folder = `styles/${id}`;
  let tar: Buffer;
  try {
    tar = execFileSync("git", ["archive", "--format=tar.gz", tagOf(id, version), folder], {
      cwd: root,
      maxBuffer: 2 ** 28,
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    throw new Error(
      `${id} ${version} was released and this clone cannot make it again: the tag ${tagOf(id, version)} is missing. Fetch the tags: git fetch --tags. When the style was changed after its release, raise the version in styles/${id}/style.json.`,
    );
  }
  const files = [...unpack(tar)].flatMap(([path, data]): [string, Buffer][] => {
    const own = path.startsWith(`${folder}/`) ? path.slice(folder.length + 1) : "";
    return own && isHandedOn(own) ? [[own, data]] : [];
  });
  return pack(new Map(files));
}

/** When a command was changed last, as it says itself in its second line. */
const changedIn = (tool: Buffer) =>
  /^\/\/ livery \S+ of (\S+?),/m.exec(tool.subarray(0, 400).toString("utf8"))?.[1];

/** What the site serves, by the path below its root. */
export function published(record = recorded()): Map<string, Buffer> {
  const served = new Map<string, Buffer>();
  const add = (version: string, address: string, data: Buffer): Release => {
    served.set(address.slice(1), data);
    return { version, address, sha256: sha256(data), bytes: data.length };
  };
  const newestFirst = <One extends Release>(all: One[]) =>
    all.sort((one, other) => order(other.version, one.version));

  const styles: Index["styles"] = {};
  for (const id of new Set([...stylesHere(), ...Object.keys(record.styles)])) {
    const all: StyleRelease[] = [];
    const say = (version: string, data: Buffer) => {
      const { name, summary, spec } = manifestOf(unpack(data));
      const release = add(version, `/v/styles/${id}-${version}.tgz`, data);
      all.push({ ...release, name, summary, spec });
    };
    const here = stylesHere().includes(id) ? pack(filesOf(`${root}/styles/${id}`)) : undefined;
    const version = here && manifestOf(unpack(here)).version;
    const released = record.styles[id] ?? {};
    for (const [one, hash] of Object.entries(released)) {
      const data = here && sha256(here) === hash ? here : fromTag(id, one);
      if (sha256(data) !== hash)
        throw new Error(`${tagOf(id, one)} is not what was released: its hash is another one.`);
      say(one, data);
    }
    if (here && version && !(version in released)) say(`${version}-dev`, here);
    styles[id] = newestFirst(all);
  }

  const addTool = (version: string, data: Buffer): Release => {
    const changed = changedIn(data);
    return { ...add(version, `/v/${version}/livery.mjs`, data), ...(changed && { changed }) };
  };
  const livery = Object.entries(record.livery).map(([version, hash]) => {
    const data = gunzipSync(readFileSync(keptAt(version)));
    if (sha256(data) !== hash) throw new Error(`${keptAt(version)} is not what was released.`);
    return addTool(version, data);
  });
  const { version } = JSON.parse(readFileSync(`${root}/cli/package.json`, "utf8")) as {
    version: string;
  };
  if (!(version in record.livery)) {
    const built = `${root}/cli/dist/livery.mjs`;
    if (!existsSync(built))
      throw new Error("The command is not built: pnpm --filter ./cli run build");
    livery.push(addTool(`${version}-dev`, readFileSync(built)));
  }
  const index: Index = { livery: newestFirst(livery), styles };
  served.set("v/index.json", Buffer.from(`${JSON.stringify(index, null, 2)}\n`));
  return served;
}
