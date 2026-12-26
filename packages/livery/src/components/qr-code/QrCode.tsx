"use client";

import {
  partVariables,
  type QrCodeProps,
  qrCode,
  rootAttributes,
} from "@openlinkos/livery-spec/runtime";
import { correction, generate } from "lean-qr";
import { toSvgPath } from "lean-qr/extras/svg";
import { useMemo } from "react";
import { report } from "../../foundation/index.ts";

/** The empty edge that the standard asks for, in modules. */
const edge = 4;

function draw(value: string): { readonly size: number; readonly d: string } {
  try {
    // Enough to be read with a reflection on the screen, and still coarse.
    const code = generate(value, { minCorrectionLevel: correction.M });
    return { size: code.size, d: toSvgPath(code) };
  } catch {
    // The page goes on without it. What stands beside the picture says the same in words.
    report("QrCode has a `value` that is too long for a picture. At most 2,000 characters fit.");
    return { size: 21, d: "" };
  }
}

export function QrCode({ label, value, ref }: QrCodeProps) {
  const { size, d } = useMemo(() => draw(value), [value]);
  const side = size + 2 * edge;
  return (
    <svg
      {...rootAttributes(qrCode, {})}
      ref={ref}
      style={partVariables(qrCode, { modules: side })}
      viewBox={`${-edge} ${-edge} ${side} ${side}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
    >
      {/* Not for a style to choose: many cameras read nothing that is light on dark. */}
      <rect x={-edge} y={-edge} width={side} height={side} fill="white" />
      <path d={d} fill="black" />
    </svg>
  );
}
