// The accent of a project in the place of that of its style: the same roles, as light and as dark as
// the style has them, in the hue of the project.
import { type Colour, colourFrom, contrast, shown, writeColour } from "./colour.ts";
import { exitCode, Stop } from "./result.ts";
import type { Specification } from "./specification.ts";
import { type Mode, modes, propertyOf, type StyleManifest, valuesIn } from "./style-manifest.ts";

export function accentFrom(text: string): Colour {
  const colour = colourFrom(text);
  if (colour) return colour;
  throw new Stop(
    `"${text}" is no colour that I can read. Write #7c3aed or oklch(…)`,
    exitCode.usage,
  );
}

type Colours = Readonly<Record<string, Colour>>;

/** A pair of roles that has to be readable, and how far apart it is. */
export interface Pair {
  readonly mode: Mode;
  readonly role: string;
  readonly against: string;
  readonly min: number;
  readonly is: number;
}

/** The pairs that contain one of these roles and are too close to each other. */
export function tooClose(
  values: Colours,
  roles: readonly string[],
  { tokens }: Pick<Specification, "tokens">,
  mode: Mode,
): readonly Pair[] {
  const page = values["color.surface.page"];
  if (!page) return [];
  return Object.entries(tokens).flatMap(([role, { contrast: rules = [] }]) =>
    rules.flatMap(({ against, min }) =>
      against.flatMap((ground): readonly Pair[] => {
        const [front, back] = [values[role], values[ground]];
        if (!front || !back || !(roles.includes(role) || roles.includes(ground))) return [];
        const is = contrast(front, back, page);
        return is < min ? [{ mode, role, against: ground, min, is }] : [];
      }),
    ),
  );
}

/** Every colour of a style in one mode, by the name of its role. */
export function coloursOf(
  manifest: StyleManifest,
  { tokens }: Pick<Specification, "tokens">,
  mode: Mode,
): Colours {
  const values = valuesIn(manifest, mode);
  return Object.fromEntries(
    Object.keys(tokens).flatMap((role) => {
      const colour = colourFrom(values[propertyOf(role)] ?? "");
      return colour ? [[role, colour]] : [];
    }),
  );
}

/** Lighter or darker in small steps, the nearest first. */
const steps = Array.from({ length: 41 }, (_, at) => (at % 2 ? 1 : -1) * Math.ceil(at / 2) * 0.01);
/** Less than this is a grey, whose hue says nothing. */
const grey = 0.02;

function branded(
  accent: Colour,
  manifest: StyleManifest,
  spec: Pick<Specification, "tokens">,
  mode: Mode,
): Colours {
  const own = coloursOf(manifest, spec, mode);
  const roles = manifest.brand?.roles ?? [];
  const of = own["color.accent.fill"]?.chroma ?? accent.chroma;
  // A muted colour stays muted, and a loud one does not get louder than the style is.
  const strength = accent.chroma < grey ? 0 : Math.min(1.1, Math.max(0.4, accent.chroma / of));
  const inHue = (colour: Colour, by = 0): Colour =>
    shown({
      ...colour,
      lightness: Math.min(0.98, Math.max(0.1, colour.lightness + by)),
      chroma: colour.chroma * strength,
      hue: accent.hue,
    });
  const values: Record<string, Colour> = { ...own };
  // What lies on the accent stays as it is when that is white or black.
  const tinted = roles.filter((role) => (own[role]?.chroma ?? 0) > grey);
  for (const role of tinted) values[role] = inHue(own[role] as Colour);
  for (const role of tinted) {
    const start = own[role] as Colour;
    const fits = steps.find((by) => {
      const tried = { ...values, [role]: inHue(start, by) };
      return tooClose(tried, [role], spec, mode).length === 0;
    });
    values[role] = inHue(start, fits ?? 0);
  }
  return Object.fromEntries(roles.flatMap((role) => (values[role] ? [[role, values[role]]] : [])));
}

const mark = /\/\* Made by livery init --accent (\S.*?)\. /;
/** The accent that a sheet was made from, when this command has made it. */
export const accentIn = (css: string) => mark.exec(css)?.[1];

/** The sheet `brand.css`. */
export function brandSheet(
  accent: string,
  manifest: StyleManifest,
  spec: Pick<Specification, "tokens">,
): string {
  if (!manifest.brand)
    throw new Stop(`${manifest.title} does not say which tokens a project may change`);
  const colour = accentFrom(accent);
  const [light, dark] = modes.map((mode) =>
    Object.entries(branded(colour, manifest, spec, mode)).map(
      ([role, value]) => `${propertyOf(role)}: ${writeColour(value)};`,
    ),
  );
  const block = (lines: readonly string[] = [], indent: string) =>
    lines.map((line) => `${indent}${line}\n`).join("");
  return `/* Made by livery init --accent ${accent}. The accent of this product, in the places where the style
   has its own. Tokens only: how components look is for the style to say. */
@layer livery.brand {
  :root,
  [data-mode="light"] {
${block(light, "    ")}  }

  @media (prefers-color-scheme: dark) {
    :root:not([data-mode]) {
${block(dark, "      ")}    }
  }

  [data-mode="dark"] {
${block(dark, "    ")}  }
}
`;
}

/** What a sheet of the project sets, by mode. Only colours that are written out can be read. */
export function valuesSetIn(css: string): Readonly<Record<Mode, Readonly<Record<string, string>>>> {
  const found: Record<Mode, Record<string, string>> = { light: {}, dark: {} };
  for (const [, selector = "", body = ""] of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const mode = /data-mode="dark"|:not\(\[data-mode/.test(selector) ? "dark" : "light";
    for (const [, name = "", value = ""] of body.matchAll(/(--lv-[\w-]+)\s*:\s*([^;]+);/g)) {
      found[mode][name] = value.trim();
      // What is set for light holds in dark too, until something else is said there.
      if (mode === "light") found.dark[name] ??= value.trim();
    }
  }
  return found;
}
