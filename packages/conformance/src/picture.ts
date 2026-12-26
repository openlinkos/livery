import { corner, tell } from "./browser.ts";
import { contrast, difference, type Rgb } from "./color.ts";
import { withoutMovement } from "./mount.ts";

/** A caret that blinks is there in one picture and not in the next. */
const still = new CSSStyleSheet();
still.replaceSync("input, textarea, [contenteditable] { caret-color: transparent !important }");

/** A picture of the window as the browser draws it, without anything that moves. */
export async function picture(): Promise<ImageData> {
  if (!document.adoptedStyleSheets.includes(still)) {
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, still];
  }
  await document.fonts.ready;
  const { data: base64 } = await withoutMovement(() =>
    tell<{ data: string }>("Page.captureScreenshot", {
      format: "png",
      clip: { ...corner(), width: window.innerWidth, height: window.innerHeight, scale: 1 },
      optimizeForSpeed: true,
    }),
  );
  const response = await fetch(`data:image/png;base64,${base64}`);
  const bitmap = await createImageBitmap(await response.blob());
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("the browser has no canvas");
  context.drawImage(bitmap, 0, 0);
  return context.getImageData(0, 0, bitmap.width, bitmap.height);
}

export interface Area {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface Counting {
  /** Only what differs in lightness by this contrast. Otherwise every difference that can be seen. */
  readonly contrast?: number;
  /** Only pixels in this piece of the window. */
  readonly within?: Area;
}

/** Side by side, colours that are closer than this in OKLab look the same. */
export const visible = 0.025;

/** How many CSS pixels differ. */
export function changedPixels(
  before: ImageData,
  after: ImageData,
  { contrast: min, within }: Counting = {},
): number {
  if (before.width !== after.width || before.height !== after.height) {
    throw new Error("the page changed its size");
  }
  const [a, b] = [before.data, after.data];
  const scale = window.devicePixelRatio;
  const { left = 0, top = 0, right = Infinity, bottom = Infinity } = within ?? {};
  let count = 0;
  for (let index = 0; index < a.length; index += 4) {
    const [r1 = 0, g1 = 0, b1 = 0] = [a[index], a[index + 1], a[index + 2]];
    const [r2 = 0, g2 = 0, b2 = 0] = [b[index], b[index + 1], b[index + 2]];
    if (r1 === r2 && g1 === g2 && b1 === b2) continue;
    const pixel = index / 4;
    const [x, y] = [(pixel % before.width) / scale, Math.floor(pixel / before.width) / scale];
    if (x < left || x >= right || y < top || y >= bottom) continue;
    const [one, other] = [[r1, g1, b1] as const, [r2, g2, b2] as const];
    if (min === undefined ? difference(one, other) >= visible : contrast(one, other) >= min) {
      count += 1;
    }
  }
  return Math.round(count / scale ** 2);
}

/** The colour of one CSS pixel. */
export function pixelAt({ data, width, height }: ImageData, x: number, y: number): Rgb | undefined {
  const scale = window.devicePixelRatio;
  const [column, row] = [Math.floor(x * scale), Math.floor(y * scale)];
  if (column < 0 || row < 0 || column >= width || row >= height) return undefined;
  const at = 4 * (row * width + column);
  return [data[at] ?? 0, data[at + 1] ?? 0, data[at + 2] ?? 0];
}
