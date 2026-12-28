import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { type ReactNode, useId, useRef, useState } from "react";
import { partAt, useElsewhere } from "../lib/elsewhere";
import { inRow, named } from "../lib/language";
import { useWidth } from "../lib/width";
import { Turning } from "./number";

interface TimeWords {
  /** Writes a value the way the application does, without its unit. */
  write: (value: number) => string;
  /** Writes the moment that is pointed at. */
  moment: (at: number) => string;
  /** Writes a moment under the chart, as short as it can be. */
  tick: (at: number) => string;
}

/** The column at the end of a chart in which the values of its scale stand. */
const scaleRoom = 44;

/** An amount of the scale that fits, and the values at which the bands change. */
function scaleOf(low: number, high: number, height: number, count: number) {
  const scale = scaleLinear().domain([low, high]).nice(count).range([height, 0]);
  return { scale, ticks: scale.ticks(count) };
}

/** Moments for the words under a chart, a little away from both edges. */
const momentsOf = (width: number) => {
  const count = Math.max(2, Math.min(8, Math.floor(width / 110)));
  return Array.from({ length: count }, (_, index) => (index + 0.5) / count);
};

/**
 * What lets a chart be read moment by moment, with the mouse, a finger or the arrow keys. A graphic of your
 * own can have it too: it lies over the graphic and says which moment is meant.
 */
export function Pointer({
  label,
  width,
  count,
  at,
  words,
  onMove,
}: {
  label: string;
  width: number | string;
  count: number;
  at: number | null;
  words: (index: number) => string;
  onMove: (index: number | null) => void;
}) {
  const range = useRef<HTMLInputElement>(null);
  useElsewhere(range, at !== null, () => onMove(null));
  // A range over the chart: the browser brings the keyboard and the screen reader with it.
  return (
    <input
      ref={range}
      type="range"
      className="docket-chart-pointer"
      style={{ width }}
      aria-label={label}
      aria-valuetext={words(at ?? count - 1)}
      min={0}
      max={count - 1}
      value={at ?? count - 1}
      onChange={(event) => onMove(Number(event.target.value))}
      onPointerMove={(event) => onMove(partAt(event, count))}
      onClick={(event) => onMove(partAt(event, count))}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") onMove(null);
      }}
      // The finger scrolls the page.
      onPointerCancel={() => onMove(null)}
      onBlur={() => onMove(null)}
    />
  );
}

export interface LineChartProps extends TimeWords {
  /** What it shows. */
  label: string;
  times: number[];
  /** Up to six courses. Null is a moment without a value, and the line has a hole there. */
  series: { key: string; label: string; values: (number | null)[] }[];
  /** Stretches without values. Each is a plane of the state "wrong", with its words. */
  gaps?: { from: number; to: number; label: string }[];
  unit?: string;
  /** The height of the drawing in pixels, without the numbers over it. */
  height?: number;
  /** The moment that is now, when the values go on after it. What is only expected lies on a plane of its own. */
  now?: { at: number; label: string };
  /** A value that must not be passed, and its words. */
  limit?: { value: number; label: string };
  /** Said in place of the lines while there is no value at all, such as "No readings yet". */
  empty?: string;
  /** At the end of the row of numbers, such as the choice of a range. */
  end?: ReactNode;
}

/**
 * Values over time. The numbers over the chart name its lines, and show the moment that is pointed at
 * or reached with the arrow keys. The scale is told by bands and not by lines.
 */
export function LineChart({
  label,
  times,
  series,
  gaps = [],
  unit,
  height = 240,
  now,
  limit,
  write,
  moment,
  tick,
  empty,
  end,
}: LineChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const clip = useId();
  const all = series.flatMap((one) => one.values.filter((value) => value !== null));
  const nothing = all.length === 0;
  if (limit) all.push(limit.value);
  const { scale, ticks } = scaleOf(Math.min(...all), Math.max(...all), height, 4);
  const [first = 0, last = 1] = [times[0], times.at(-1)];
  const plot = Math.max(0, width - scaleRoom);
  const x = scaleLinear().domain([first, last]).range([0, plot]);
  const path = line<number | null>()
    .defined((value) => value !== null)
    .x((_, index) => x(times[index] ?? first))
    .y((value) => scale(value ?? 0));
  const present = now ? times.findLastIndex((time) => time <= now.at) : times.length - 1;
  const shown = (values: (number | null)[]) =>
    at === null ? values.slice(0, present + 1).findLast((value) => value !== null) : values[at];
  const say = (index: number) =>
    named(
      moment(times[index] ?? first),
      inRow(
        series.map((one) => {
          const value = one.values[index];
          return `${one.label} ${value === null || value === undefined ? "–" : write(value)}`;
        }),
      ),
    );
  return (
    <figure className="docket-chart">
      <figcaption>
        <dl>
          {series.map((one, index) => {
            const value = shown(one.values);
            return (
              <div key={one.key} data-course={index + 1}>
                <dt>{one.label}</dt>
                <dd>
                  <Turning>{value === null || value === undefined ? "–" : write(value)}</Turning>
                  {unit && <small>{unit}</small>}
                </dd>
              </div>
            );
          })}
        </dl>
        <time>{moment(times[at ?? present] ?? last)}</time>
        {end}
      </figcaption>
      <div ref={ref} className="docket-chart-plot" style={{ height }}>
        {nothing && <p className="docket-chart-empty">{empty}</p>}
        {width > 0 && !nothing && (
          <svg width={width} height={height} aria-hidden>
            <clipPath id={clip}>
              <rect className="docket-chart-curtain" width={width} height={height} />
            </clipPath>
            {ticks.map((value, index) => {
              const next = ticks[index + 1];
              if (next === undefined || index % 2) return null;
              return (
                <rect
                  key={value}
                  className="docket-chart-band"
                  y={scale(next)}
                  width={width}
                  height={scale(value) - scale(next)}
                />
              );
            })}
            {gaps.map((gap) => (
              <rect
                key={gap.from}
                className="docket-chart-gap"
                x={x(gap.from)}
                width={Math.max(2, x(gap.to) - x(gap.from))}
                height={height}
              />
            ))}
            {now && (
              <rect
                className="docket-chart-expected"
                x={x(now.at)}
                width={Math.max(0, plot - x(now.at))}
                height={height}
              />
            )}
            {limit && (
              <rect
                className="docket-chart-limit"
                y={scale.range()[1]}
                width={width}
                height={scale(limit.value)}
              />
            )}
            {at !== null && (
              <rect
                className="docket-chart-now"
                x={x(times[at] ?? first) - 14}
                width={28}
                height={height}
              />
            )}
            <g clipPath={`url(#${clip})`}>
              {series.map((one, index) => (
                <path
                  key={one.key}
                  data-course={index + 1}
                  className="docket-chart-line"
                  d={path(one.values) ?? undefined}
                />
              ))}
            </g>
            {at !== null &&
              series.map((one, index) => {
                const value = one.values[at];
                return value === null || value === undefined ? null : (
                  <circle
                    key={one.key}
                    data-course={index + 1}
                    className="docket-chart-dot"
                    cx={x(times[at] ?? first)}
                    cy={scale(value)}
                    r={6}
                  />
                );
              })}
          </svg>
        )}
        {ticks.slice(1).map((value) => (
          <small key={value} className="docket-chart-value" style={{ top: scale(value) }}>
            {write(value)}
          </small>
        ))}
        {gaps
          .filter((gap) => x(gap.to) - x(gap.from) > 64)
          .map((gap) => (
            <small
              key={gap.from}
              className="docket-chart-gap-word"
              style={{ left: x(gap.from), width: x(gap.to) - x(gap.from) }}
            >
              {gap.label}
            </small>
          ))}
        {now && (
          <small className="docket-chart-expected-word" style={{ left: x(now.at) }}>
            {now.label}
          </small>
        )}
        {limit && (
          <small className="docket-chart-limit-word" style={{ top: scale(limit.value) }}>
            {limit.label}
          </small>
        )}
        <Pointer
          label={label}
          width={plot}
          count={times.length}
          at={at}
          words={say}
          onMove={setAt}
        />
      </div>
      <div className="docket-chart-moments" aria-hidden>
        {momentsOf(plot).map((share) => (
          <small key={share} style={{ left: share * plot }}>
            {tick(first + share * (last - first))}
          </small>
        ))}
      </div>
    </figure>
  );
}

export interface BarChartProps extends TimeWords {
  /** What it shows. */
  label: string;
  /** One for each stretch of time. The values lie on one another in the order of `parts`. */
  bars: { from: number; values: number[] }[];
  /** The names of the values, the largest first. */
  parts: string[];
  /** The height of the drawing in pixels. */
  height?: number;
  /** Without the scale and the moments, for a small plane that only shows the shape. */
  bare?: boolean;
  /** Called with the bar that is pointed at, so that a number beside the chart can follow. */
  onPoint?: (index: number | null) => void;
}

/** Amounts for each stretch of time. The bars touch, so that they are read as one shape. */
export function BarChart({
  label,
  bars,
  parts,
  height = 160,
  bare,
  onPoint,
  write,
  moment,
  tick,
}: BarChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const totals = bars.map((bar) => bar.values.reduce((sum, value) => sum + value, 0));
  const { scale, ticks } = scaleOf(0, Math.max(...totals), height, bare ? 2 : 3);
  const plot = bare ? width : Math.max(0, width - scaleRoom);
  const step = plot / bars.length;
  const point = (index: number | null) => {
    setAt(index);
    onPoint?.(index);
  };
  // A step for each bar: every value stands at the beginning and at the end of its stretch.
  const steps = (upTo: number) => {
    return `M0 ${height}${bars
      .map((bar, index) => {
        const y = scale(bar.values.slice(0, upTo).reduce((sum, value) => sum + value, 0));
        return `L${index * step} ${y}L${(index + 1) * step} ${y}`;
      })
      .join("")}L${plot} ${height}Z`;
  };
  return (
    <figure className="docket-chart" data-bare={bare || undefined}>
      <div ref={ref} className="docket-chart-plot" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} aria-hidden>
            {!bare &&
              ticks.map((value, index) => {
                const next = ticks[index + 1];
                if (next === undefined || index % 2) return null;
                return (
                  <rect
                    key={value}
                    className="docket-chart-band"
                    y={scale(next)}
                    width={width}
                    height={scale(value) - scale(next)}
                  />
                );
              })}
            {parts
              .map((part, index) => (
                <path
                  key={part}
                  data-course={index + 1}
                  className="docket-chart-shape"
                  d={steps(index + 1)}
                />
              ))
              .reverse()}
            {at !== null && (
              <rect className="docket-chart-now" x={at * step} width={step} height={height} />
            )}
          </svg>
        )}
        {!bare &&
          ticks.slice(1).map((value) => (
            <small key={value} className="docket-chart-value" style={{ top: scale(value) }}>
              {write(value)}
            </small>
          ))}
        {!bare && (
          <Pointer
            label={label}
            width={plot}
            count={bars.length}
            at={at}
            words={(index) =>
              named(
                moment(bars[index]?.from ?? 0),
                inRow(
                  parts.map((part, place) => `${part} ${write(bars[index]?.values[place] ?? 0)}`),
                ),
              )
            }
            onMove={point}
          />
        )}
      </div>
      {!bare && (
        <div className="docket-chart-moments" aria-hidden>
          {momentsOf(plot).map((share) => (
            <small key={share} style={{ left: share * plot }}>
              {tick(bars[Math.floor(share * bars.length)]?.from ?? 0)}
            </small>
          ))}
        </div>
      )}
    </figure>
  );
}
