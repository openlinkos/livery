import { useLayoutEffect, useRef, useState } from "react";
import { glide, showChange } from "../foundation/index.ts";
import type { Mover } from "../foundation/motion/running.ts";

/** What a drawing shows, along both of its axes, and how large it is drawn. */
export interface Extent {
  /** What stands at the left and at the right end. */
  readonly start: number;
  readonly end: number;
  /** What stands at the lower and at the upper end. */
  readonly from: number;
  readonly to: number;
  readonly width: number;
  readonly height: number;
}

/** So much of the one has to be in the other, or it is another picture. */
const shared = 0.2;
const most = 8;

/** Whether one can follow the way from one to the other: a later hour, and not another month. */
export function isRelated(one: Extent, other: Extent): boolean {
  const overlap = Math.min(one.end, other.end) - Math.max(one.start, other.start);
  const longer = Math.max(one.end - one.start, other.end - other.start);
  const ratio = (one.to - one.from) / (other.to - other.from);
  return overlap >= shared * longer && ratio <= most && ratio >= 1 / most;
}

/** Where a drawing for `now` stands when the scales of `before` are still there. */
export function wayFrom(before: Extent, now: Extent): Readonly<Record<string, string>> {
  const { width, height } = now;
  const time = before.end - before.start;
  const value = before.to - before.from;
  const wide = (now.end - now.start) / time;
  const high = (now.to - now.from) / value;
  return {
    "--livery-move-x": `${((now.start - before.start) / time) * width}px`,
    "--livery-move-y": `${(1 - (now.from - before.from) / value - high) * height}px`,
    "--livery-scale-x": String(wide),
    "--livery-scale-y": String(high),
  };
}

/** A dot goes the same way, and keeps its size. */
function wayOfPoint(
  { x, y, width, height }: DOMRect,
  way: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> {
  const along = (axis: "x" | "y", place: number) => {
    const move = Number.parseFloat(way[`--livery-move-${axis}`] ?? "0");
    return `${place * Number(way[`--livery-scale-${axis}`]) + move - place}px`;
  };
  return {
    "--livery-move-x": along("x", x + width / 2),
    "--livery-move-y": along("y", y + height / 2),
  };
}

const isSame = (one: Extent, other: Extent) =>
  one.start === other.start &&
  one.end === other.end &&
  one.from === other.from &&
  one.to === other.to;

const isKnown = (extent: Extent) => Object.values(extent).every(Number.isFinite);

/**
 * When the figures or the time are others, the courses go from the old scales to the new ones, so
 * that one sees what became of them. With the same scales they only change their shape. `find` gives
 * the courses, `points` the dots on them, and `drawn` is another object whenever they are drawn anew.
 *
 * Gives a number that is another one when the two pictures have too little in common. As a `key` it
 * lets the old one go and the new one come.
 */
export function useGlide(
  extent: Extent | undefined,
  drawn: unknown,
  find: () => Iterable<Mover>,
  points: () => Iterable<SVGGraphicsElement>,
): number {
  const [{ seen, picture }, setSeen] = useState({ seen: extent, picture: 0 });
  if (extent && (!seen || !isSame(seen, extent))) {
    const isOther = seen !== undefined && !isRelated(seen, extent);
    setSeen({ seen: extent, picture: picture + Number(isOther) });
  }

  const before = useRef<{ readonly extent: Extent; readonly drawn: unknown }>(undefined);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `find` is asked, and is no reason
  useLayoutEffect(() => {
    const was = before.current;
    before.current = extent && { extent, drawn };
    if (!was || !extent || was.drawn === drawn) return;
    const { extent: old } = was;
    // A window that is made wider is followed at once.
    if (old.width !== extent.width || old.height !== extent.height || !isKnown(extent)) return;
    if (isSame(old, extent)) for (const course of find()) showChange(course);
    else if (isRelated(old, extent)) {
      const way = wayFrom(old, extent);
      // What is read of the drawing is read before anything in it is changed.
      const dots = [...points()].map((dot) => [dot, wayOfPoint(dot.getBBox(), way)] as const);
      for (const course of find()) glide(course, way);
      for (const [dot, own] of dots) glide(dot, own);
    }
  }, [extent, drawn]);
  return picture;
}
