export type Rgb = readonly [red: number, green: number, blue: number];

function newContext(): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const found = canvas.getContext("2d", { willReadFrequently: true });
  if (!found) throw new Error("the browser has no canvas");
  return found;
}
let context = newContext();

/** What stands on the canvas after both, or undefined when nothing does. */
function drawn(color: string, ground: Rgb): Rgb | undefined {
  const probe = "#010203";
  context.fillStyle = probe;
  context.fillStyle = color;
  if (context.fillStyle === probe) throw new Error(`"${color}" is not a colour`);
  const ink = context.fillStyle;
  context.fillStyle = `rgb(${ground.join(" ")})`;
  context.fillRect(0, 0, 1, 1);
  context.fillStyle = ink;
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0, alpha] = context.getImageData(0, 0, 1, 1).data;
  return alpha === 255 ? [red, green, blue] : undefined;
}

/**
 * What the screen shows when a CSS colour is laid over an opaque one. The browser does it, so any
 * colour it understands works, translucent and wide ones included.
 */
export function over(color: string, ground: Rgb): Rgb {
  const first = drawn(color, ground);
  if (first) return first;
  // When the process that draws for all pages ends, the browser takes their canvases away. On such a
  // one every colour is the same, and every text would be as weak as it can be.
  context = newContext();
  const second = drawn(color, ground);
  if (!second) throw new Error("the browser draws nothing on a canvas");
  return second;
}

const white: Rgb = [255, 255, 255];

function linear(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

const luminance = ([red, green, blue]: Rgb) =>
  0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);

/** WCAG contrast, with two decimals. */
export function contrast(one: Rgb, other: Rgb): number {
  const [dark = 0, light = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100;
}

type Matrix = readonly [Rgb, Rgb, Rgb];

const everyCone: Matrix = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/**
 * How people without one of the cones see a colour, in linear RGB. Machado, Oliveira and Fernandes,
 * "A Physiologically-based Model for Simulation of Color Vision Deficiency", 2009, severity 1.
 */
export const eyes: Readonly<Record<string, Matrix>> = {
  "all cones": everyCone,
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
};

/** Distance in OKLab, where 0.02 is just about visible side by side. */
export function difference(one: Rgb, other: Rgb, eye: Matrix = everyCone): number {
  const [a, b] = [oklab(one, eye), oklab(other, eye)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function oklab(color: Rgb, eye: Matrix): Rgb {
  const light = color.map(linear) as unknown as Rgb;
  const seen = ([x, y, z]: Rgb) =>
    Math.min(1, Math.max(0, x * light[0] + y * light[1] + z * light[2]));
  const [r, g, b] = [seen(eye[0]), seen(eye[1]), seen(eye[2])];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

interface Painted {
  readonly ink: Rgb;
  readonly ground: Rgb;
}

const colors = /(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)/g;

/** The colours that can lie behind something: one, or every stop of a gradient. */
function groundsOf(style: CSSStyleDeclaration, below: Rgb): Rgb[] {
  const plain = over(style.backgroundColor, below);
  if (style.backgroundImage === "none") return [plain];
  if (style.backgroundImage.includes("url(")) {
    throw new Error("text stands on a picture, where its contrast cannot be computed");
  }
  return (style.backgroundImage.match(colors) ?? []).map((stop) => over(stop, plain));
}

const mix = (from: Rgb, to: Rgb, share: number): Rgb => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
  from[2] + (to[2] - from[2]) * share,
];

/**
 * The colours of an element's text and of what is behind it, with every translucent layer and every
 * opacity between them and the page. A gradient gives several answers.
 */
export function paintedText(element: Element, ink: string): Painted[] {
  const chain: Element[] = [];
  for (let next: Element | null = element; next; next = next.parentElement) chain.unshift(next);

  const paint = (index: number, below: Rgb): Painted[] => {
    const current = chain[index];
    if (!current) return [];
    const style = getComputedStyle(current);
    const opacity = Number(style.opacity);
    return groundsOf(style, below)
      .flatMap((ground) =>
        index === chain.length - 1
          ? [{ ink: over(ink, ground), ground }]
          : paint(index + 1, ground),
      )
      .map((result) => ({
        ink: mix(below, result.ink, opacity),
        ground: mix(below, result.ground, opacity),
      }));
  };
  return paint(0, white);
}
