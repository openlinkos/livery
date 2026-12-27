import type { CSSProperties } from "react";

const hues = [262, 200, 165, 300, 335, 45, 75, 230];

/** The hue of a name: the same one every time, so that a person is known by it. */
export function hueOf(name: string): number {
  let sum = 0;
  for (const letter of name) sum = Math.imul(sum ^ (letter.codePointAt(0) ?? 0), 0x9e3779b1);
  return hues[(sum >>> 0) >>> 29] ?? 262;
}

export const hueStyle = (hue: number): CSSProperties => ({ "--hue": hue }) as CSSProperties;
