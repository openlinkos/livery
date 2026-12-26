import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readJson } from "./files.ts";

export interface Manifest {
  spec: number;
  id: string;
  name: string;
  version: string;
  summary: string;
  prefix: string;
  css: string;
  values: Record<string, string>;
  components: Record<string, string>;
  own: Record<string, { file: string; what: string }>;
  recipes: Record<string, string>;
  example: string;
}

export interface Style {
  folder: string;
  manifest: Manifest;
}

const here = fileURLToPath(new URL(".", import.meta.url));
/** Where a folder of this repository lies: at its root, or beside the built command in a package. */
const placeOf = (name: string) =>
  [join(here, "../..", name), join(here, "..", name)].find((one) =>
    existsSync(join(one, name === "spec" ? "style.schema.json" : ".")),
  );

export const styleAt = (folder: string): Style => ({
  folder,
  manifest: readJson<Manifest>(join(folder, "style.json")),
});

export function officialStyles(): Style[] {
  const place = placeOf("styles");
  if (!place) return [];
  return readdirSync(place)
    .filter((name) => existsSync(join(place, name, "style.json")))
    .map((name) => styleAt(join(place, name)));
}

/** The documents of the specification by name. */
export function documents(): Record<string, string> {
  const place = placeOf("spec");
  if (!place) return {};
  const names = readdirSync(place).filter((name) => name.endsWith(".md") && name !== "CHANGES.md");
  return Object.fromEntries(
    names.map((name) => [name.replace(".md", "").toLowerCase(), join(place, name)]),
  );
}

/** A style by its id, or by the path of its folder. */
export function styleNamed(name: string): Style {
  const official = officialStyles().find((one) => one.manifest.id === name);
  if (official) return official;
  const folder = resolve(name);
  if (existsSync(join(folder, "style.json"))) return styleAt(folder);
  const known = officialStyles().map((one) => one.manifest.id);
  throw new Error(
    `There is no style "${name}". Official styles: ${known.join(", ")}. A path to a folder with a style.json works too.`,
  );
}
