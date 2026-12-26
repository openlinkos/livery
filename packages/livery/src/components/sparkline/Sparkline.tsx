"use client";

import {
  partAttributes,
  partSelector,
  rootAttributes,
  type SparklineProps,
  sparkline,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { area, line } from "d3-shape";
import { useMemo, useRef, useState } from "react";
import { standsAlone, thin } from "../../charts/thin.ts";
import { useGlide } from "../../charts/use-glide.ts";
import { type Measured, writeFigure } from "../../foundation/figures.ts";
import { useArrange, useBothRefs, useLivery, useMessages } from "../../foundation/index.ts";

/** The drawing is stretched to the size that CSS gives it. Strokes are not, see the style sheet. */
const width = 100;
const height = 100;

/** What goes from the old scales to the new ones. The dot comes anew. */
const courses = `${partSelector(sparkline, "area")}, ${partSelector(sparkline, "line")}`;

/** More columns than a sparkline has pixels. */
const columns = 240;

export function Sparkline(props: SparklineProps) {
  const { label, values, measure, unit, status, ref } = withDefaults(sparkline, props);
  const { locale } = useLivery();
  const message = useMessages(sparkline);
  const arrange = useArrange(sparkline);
  const drawing = useMemo(() => draw(values), [values]);
  const root = useRef<SVGSVGElement>(null);
  const bothRefs = useBothRefs(root, ref);
  const [seen, setSeen] = useState({ values, start: 0 });
  // Where the values begin on an axis that goes on when new ones come.
  if (seen.values !== values) {
    setSeen({ values, start: seen.start + shiftBetween(seen.values, values) });
  }
  const { start } = seen;
  const { low = 0, high = 0 } = drawing ?? {};
  const length = values.length;
  const extent = useMemo(
    () => ({ start, end: start + length - 1, ...levels(low, high), width, height }),
    [start, length, low, high],
  );
  const picture = useGlide(
    drawing && extent,
    drawing?.line,
    () => root.current?.querySelectorAll<SVGElement>(courses) ?? [],
    () => root.current?.querySelectorAll<SVGPathElement>(partSelector(sparkline, "dot")) ?? [],
  );
  const write = (value: number) => writeFigure(value, { measure, unit } as Measured, locale);
  return (
    <svg
      {...rootAttributes(sparkline, { measure, status, empty: drawing === undefined })}
      ref={bothRefs}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={
        drawing
          ? message("summary", {
              label,
              first: write(drawing.first),
              last: write(drawing.last),
              low: write(drawing.low),
              high: write(drawing.high),
            })
          : message("nothing", { label })
      }
    >
      {drawing &&
        arrange("root", {
          area: (
            <path key={`area ${picture}`} {...partAttributes(sparkline, "area")} d={drawing.area} />
          ),
          line: (
            <path key={`line ${picture}`} {...partAttributes(sparkline, "line")} d={drawing.line} />
          ),
          // Another one with every new figure, so that it can be seen to come.
          dot: <path key={drawing.line} {...partAttributes(sparkline, "dot")} d={drawing.dots} />,
        })}
    </svg>
  );
}

/** The lowest and the highest value. A figure that never changes runs through the middle. */
const levels = (low: number, high: number) =>
  high > low ? { from: low, to: high } : { from: low - 1, to: low + 1 };

/** So many figures are looked for that went at the beginning when new ones came. */
const latest = 10;

/** How many figures have gone at the beginning, because newer ones came at the end. */
function shiftBetween(before: SparklineProps["values"], now: SparklineProps["values"]): number {
  const probe = Math.min(before.length, now.length) - latest;
  for (let shift = 0; shift <= latest; shift++) {
    const length = Math.min(before.length - shift, now.length);
    if (length < 2 || (shift > 0 && length < probe)) break;
    let index = 0;
    while (index < length && now[index] === before[index + shift]) index++;
    if (index === length) return shift;
  }
  return 0;
}

function draw(values: SparklineProps["values"]) {
  const known = values.filter((value) => value !== null && Number.isFinite(value)) as number[];
  const [first, last] = [known[0], known.at(-1)];
  if (first === undefined || last === undefined) return undefined;
  const low = known.reduce((a, b) => Math.min(a, b));
  const high = known.reduce((a, b) => Math.max(a, b));

  const x = (index: number) => (values.length > 1 ? (index / (values.length - 1)) * width : width);
  const { from, to } = levels(low, high);
  const y = (value: number) => height * (1 - (value - from) / (to - from));
  const valueAt = (index: number) => {
    const value = values[index];
    return value !== null && Number.isFinite(value) ? value : null;
  };

  const kept = thin(values.length, valueAt, columns);
  const defined = (index: number) => valueAt(index) !== null;
  const top = (index: number) => y(valueAt(index) ?? 0);
  const lastIndex = kept.findLast(defined);
  const dots = kept.filter((index) => index === lastIndex || standsAlone(index, valueAt));
  return {
    first,
    last,
    low,
    high,
    line: line<number>().defined(defined).x(x).y(top).digits(2)(kept) ?? "",
    area: area<number>().defined(defined).x(x).y0(height).y1(top).digits(2)(kept) ?? "",
    // A line without length has round ends, so it is a dot, and stays one when it is stretched.
    dots: dots.map((index) => `M${x(index).toFixed(2)},${top(index).toFixed(2)}h0`).join(""),
  };
}
