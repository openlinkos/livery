// What a style says about itself to a program.
import { join } from "node:path";
import { installed, readJson } from "./project.ts";
import { Stop } from "./result.ts";

type Values = Readonly<Record<string, string>>;

export interface Ask {
  readonly id: string;
  readonly what: string;
  readonly why: string;
}

export interface StyleManifest {
  readonly name: string;
  readonly title: string;
  readonly spec: number;
  readonly fonts: Readonly<Record<string, { readonly family: string }>>;
  readonly brand?: { readonly roles: readonly string[]; readonly limits: string };
  readonly asks?: readonly Ask[];
  readonly values: { readonly base: Values; readonly dark: Values; readonly compact: Values };
}

export function manifestOf(root: string, style: string): StyleManifest {
  const folder = installed(root, style);
  if (!folder) throw new Stop(`${style} is not installed`);
  return readJson(join(folder, "dist/manifest.json"));
}

export const propertyOf = (role: string) => `--lv-${role.replaceAll(".", "-")}`;

export const modes = ["light", "dark"] as const;
export type Mode = (typeof modes)[number];

/** Every custom property of the style in one mode. */
export const valuesIn = ({ values: { base, dark } }: StyleManifest, mode: Mode): Values =>
  mode === "dark" ? { ...base, ...dark } : base;

/** What a style asks, for a person who reads it in a terminal. */
export const writeAsks = (asks: readonly Ask[]) =>
  asks.map(({ what, why }) => `  ${what} ${why}\n`).join("");

/** Without what the file that names the style has done already. */
export const openAsks = (asks: readonly Ask[], appearance: string, hasBrand: boolean) =>
  asks.filter(
    ({ id }) =>
      !(id === "navigate" && /\bnavigate=/.test(appearance)) && !(id === "accent" && hasBrand),
  );
