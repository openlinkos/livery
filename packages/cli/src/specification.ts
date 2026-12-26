// The data of the specification, at the version that the project has installed. Read as files and not
// as modules: a question is answered before 78 modules would be loaded.
import { realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  ComponentDefinition,
  ComponentName,
  IconName,
  StateWord,
  TokenRole,
} from "@openlinkos/livery-spec";
import { installed, livery, readJson } from "./project.ts";

export interface Usage {
  readonly names: readonly string[];
  readonly when: readonly string[];
  readonly instead: readonly { readonly for: string; readonly use: string }[];
  readonly example: string;
  readonly rules: readonly string[];
}

export interface Pattern {
  readonly id: string;
  readonly title: string;
  readonly question: string;
  readonly when: string;
  readonly with: string;
  readonly rules: readonly string[];
  readonly not: string;
  readonly screens: readonly string[];
}

export interface Specification {
  /** Where the package is. */
  readonly folder: string;
  readonly components: Readonly<Record<ComponentName, ComponentDefinition>>;
  readonly states: Readonly<Record<StateWord, { readonly means: string }>>;
  readonly tokens: Readonly<Record<string, TokenRole>>;
  readonly icons: Readonly<Record<IconName, { readonly use: string }>>;
  readonly vocabulary: Readonly<
    Record<string, { readonly question: string; readonly values: Readonly<Record<string, string>> }>
  >;
  readonly usage: Readonly<Record<ComponentName, Usage>>;
  readonly iconNames: Readonly<Record<IconName, readonly string[]>>;
  readonly patterns: readonly Pattern[];
}

/** The one of the project, or the one that this command has brought. */
function folderFor(root: string | undefined): string {
  // Not every package manager puts a package beside those that need it, so it is looked for from there.
  const ours = root && installed(root, livery);
  const found = ours && installed(realpathSync(ours), `${livery}-spec`);
  return found || fileURLToPath(new URL("..", import.meta.resolve(`${livery}-spec`)));
}

export function specificationFor(root: string | undefined): Specification {
  const folder = folderFor(root);
  const { components, states, tokens, icons, vocabulary } = readJson(
    join(folder, "dist/spec.json"),
  );
  const guide = readJson(join(folder, "dist/guide.json"));
  return {
    folder,
    components,
    states,
    tokens,
    icons,
    vocabulary,
    usage: guide.components,
    iconNames: guide.icons,
    patterns: guide.patterns,
  };
}
