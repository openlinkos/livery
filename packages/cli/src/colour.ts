// Colours as a style writes them, and the contrast between two of them. What is needed to put the
// accent of a project in the place of that of a style, and no more.

export interface Colour {
  /** 0 is black, 1 is white. */
  readonly lightness: number;
  readonly chroma: number;
  /** In degrees. */
  readonly hue: number;
  readonly alpha: number;
}

type Triple = readonly [number, number, number];

const toLinear = (value: number) =>
  Math.abs(value) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const toEncoded = (value: number) =>
  value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

/** From OKLCH to linear sRGB. The numbers are those of CSS Color 4. */
function linearOf({ lightness, chroma, hue }: Colour): Triple {
  const angle = (hue * Math.PI) / 180;
  const [a, b] = [chroma * Math.cos(angle), chroma * Math.sin(angle)];
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function fromLinear([red, green, blue]: Triple, alpha: number): Colour {
  const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const b = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {
    lightness: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    chroma: Math.hypot(a, b),
    hue: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360,
    alpha,
  };
}

/** Reads `#7c3aed`, `#73e` and `oklch(0.53 0.2 260 / 0.09)`. */
export function colourFrom(text: string): Colour | undefined {
  const hex = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(text.trim())?.[1];
  if (hex) {
    const pairs = hex.length === 3 ? [...hex].map((digit) => digit + digit) : hex.match(/../g);
    const [red = 0, green = 0, blue = 0] = (pairs ?? []).map((pair) =>
      toLinear(Number.parseInt(pair, 16) / 255),
    );
    return fromLinear([red, green, blue], 1);
  }
  const parts =
    /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*([\d.]+)(%?)\s*)?\)$/i.exec(
      text.trim(),
    );
  if (!parts) return undefined;
  const [, lightness, percent, chroma, hue, alpha = "1", ofHundred] = parts;
  return {
    lightness: Number(lightness) / (percent ? 100 : 1),
    chroma: Number(chroma),
    hue: Number(hue),
    alpha: Number(alpha) / (ofHundred ? 100 : 1),
  };
}

const rounded = (value: number, digits: number) => String(Number(value.toFixed(digits)));
export const writeColour = ({ lightness, chroma, hue, alpha }: Colour) =>
  `oklch(${rounded(lightness, 3)} ${rounded(chroma, 3)} ${rounded(hue, 1)}${
    alpha < 1 ? ` / ${rounded(alpha, 3)}` : ""
  })`;

const isShown = (colour: Colour) =>
  linearOf(colour).every((value) => value >= -0.0005 && value <= 1.0005);

/** The same with only as much chroma as every screen can show. */
export function shown(colour: Colour): Colour {
  if (isShown(colour)) return colour;
  let [low, high] = [0, colour.chroma];
  for (let step = 0; step < 20; step += 1) {
    const middle = (low + high) / 2;
    if (isShown({ ...colour, chroma: middle })) low = middle;
    else high = middle;
  }
  return { ...colour, chroma: low };
}

/** What one sees when a colour that lets something through lies on another one. */
function onto(colour: Colour, ground: Triple): Triple {
  const under = ground.map(toEncoded);
  const [red, green, blue] = linearOf(shown(colour)).map((value, at) =>
    toLinear(
      toEncoded(Math.min(1, Math.max(0, value))) * colour.alpha +
        (under[at] ?? 0) * (1 - colour.alpha),
    ),
  );
  return [red ?? 0, green ?? 0, blue ?? 0];
}

const luminanceOf = ([red, green, blue]: Triple) => 0.2126 * red + 0.7152 * green + 0.0722 * blue;

/** The contrast of WCAG 2 between a colour and its ground, both on what lies under them. */
export function contrast(colour: Colour, ground: Colour, under: Colour): number {
  const below = onto(under, [1, 1, 1]);
  const behind = onto(ground, below);
  const [one, other] = [luminanceOf(onto(colour, behind)), luminanceOf(behind)];
  return (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);
}
