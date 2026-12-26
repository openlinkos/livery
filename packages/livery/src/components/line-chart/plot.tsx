import {
  type LineChartProps,
  lineChart,
  partAttributes,
  partSelector,
  partVariables,
} from "@openlinkos/livery-spec/runtime";
import { area as areaPath, line as linePath } from "d3-shape";
import { useCallback, useMemo, useState } from "react";
import { type Reading, ReadingTip, sayReading } from "../../charts/reading.tsx";
import { valueScale } from "../../charts/scale.ts";
import { fitLabels, placeNames, roughWidth } from "../../charts/text.ts";
import { useCursor } from "../../charts/use-cursor.ts";
import { useGlide } from "../../charts/use-glide.ts";
import { type Size, useSize } from "../../charts/use-size.ts";
import { ticksBetween } from "../../dates/moments.ts";
import { type Measured, scaleWriter, writeFigure } from "../../foundation/figures.ts";
import { useArrange, useLivery, useMessages, useTimeZone } from "../../foundation/index.ts";
import { type Drawn, type Model, type Point, type Stop, thinned } from "./model.ts";

const part = (
  name: Exclude<keyof typeof lineChart.parts, "root">,
  values: Readonly<Record<string, string | undefined>> = {},
) => partAttributes(lineChart, name, values);

const given = (values: Parameters<typeof partVariables<typeof lineChart>>[1]) =>
  partVariables(lineChart, values);

/** What goes from the old scales to the new ones. */
const courses = `${partSelector(lineChart, "area")}, ${partSelector(lineChart, "line")}`;

/** Room beyond the drawing for the half of a stroke that lies on its edge. */
const edge = 4;

export function LinePlot({
  label,
  descriptionId,
  model,
  measured,
  area,
  min,
  max,
  limits,
  readingAt,
}: {
  readonly label: string;
  readonly descriptionId: string;
  readonly model: Model;
  readonly measured: Measured;
  readonly area: boolean;
  readonly min: number | undefined;
  readonly max: number | undefined;
  readonly limits: NonNullable<LineChartProps["limits"]>;
  readonly readingAt: (stop: Stop) => Reading;
}) {
  const { locale } = useLivery();
  const zone = useTimeZone();
  const message = useMessages(lineChart);
  const arrange = useArrange(lineChart);
  const [drawing, size] = useSize();
  const [plot, setPlot] = useState<HTMLElement | null>(null);
  const { start, end, stops } = model;
  const { width, height, fontSize }: Size = size ?? { width: 0, height: 0, fontSize: 12 };
  const lineHeight = fontSize * 1.5;

  const { measure } = measured;
  const scale = useMemo(
    () => valueScale({ ...model, min, max }, { measure }, Math.min(6, Math.round(height / 48))),
    [model, min, max, measure, height],
  );
  const x = useMemo(() => {
    return (at: number) => ((at - start) / (end - start)) * width;
  }, [start, end, width]);
  const y = useMemo(() => (value: number) => (1 - scale.share(value)) * height, [scale, height]);

  const cursor = useCursor({
    keys: useMemo(() => stops.map(({ at }) => at), [stops]),
    find: (across) => nearest(stops, start + across * (end - start)),
    nearest: (at) => nearest(stops, at),
  });
  const read = cursor.index === undefined ? undefined : stops[cursor.index];
  const reading = read && readingAt(read);
  const spoken = stops[cursor.spoken];

  const share = read ? (read.at - start) / (end - start) : 0;
  const place = useCallback(() => {
    const { left, top, width, height } = plot?.getBoundingClientRect() ?? new DOMRect();
    return new DOMRect(left + share * width, top, 0, height);
  }, [plot, share]);

  const write = scaleWriter(scale.to, measured, locale);
  const ticks = useMemo(() => ticksBetween(start, end, locale, zone), [start, end, locale, zone]);
  const moments = useMemo(
    () =>
      fitLabels(
        (most) =>
          ticks(most).map(({ instant, label: text }) => ({
            at: x(instant),
            width: roughWidth(text, fontSize),
            instant,
            text,
          })),
        width,
      ),
    [ticks, x, width, fontSize],
  );
  const named = useMemo(
    () =>
      placeNames(
        [...model.events, ...model.stretches]
          .filter((note) => note.end >= start && note.start <= end)
          .map((note) => ({
            note,
            at: x(Math.max(start, note.start)),
            width: roughWidth(note.label, fontSize) + fontSize / 2,
          }))
          .sort((a, b) => a.at - b.at),
        width,
      ),
    [model, start, end, x, width, fontSize],
  );

  const extent = useMemo(
    () => (size ? { start, end, from: scale.from, to: scale.to, width, height } : undefined),
    [size, start, end, scale, width, height],
  );
  const picture = useGlide(
    extent,
    model,
    () => plot?.querySelectorAll<SVGElement>(courses) ?? [],
    () => plot?.querySelectorAll<SVGCircleElement>("circle[cx]") ?? [],
  );

  // Everything that does not follow the cursor, so that moving it does not draw the lines again.
  const still = useMemo(
    () =>
      size && (
        <>
          {model.stretches.map(({ id, status, start: from, end: to }) => {
            const [left, right] = [from, to].map((at) => Math.min(width, Math.max(0, x(at))));
            const wide = (right ?? 0) - (left ?? 0);
            const visible = to >= start && from <= end;
            return (
              <rect
                key={id}
                {...part("stretch", { status })}
                visibility={visible ? undefined : "hidden"}
                x={left}
                // A short one has to be seen as well.
                width={visible ? Math.max(2, wide) : 0}
                height={height}
              />
            );
          })}
          <path
            {...part("grid")}
            d={scale.ticks.map((tick) => `M0,${y(tick)}H${width}`).join("")}
          />
          {model.series.map((series) => (
            <Course
              key={`${picture} ${series.id}`}
              {...{ series, area, x, y, width, height, start, end }}
            />
          ))}
          {limits.map(({ id, status, value }) => (
            <line key={id} {...part("limit", { status })} x2={width} y1={y(value)} y2={y(value)} />
          ))}
          {model.events.map(({ id, status, start: at }) => {
            const visible = at >= start && at <= end;
            return (
              <line
                key={id}
                {...part("event", { status })}
                visibility={visible ? undefined : "hidden"}
                x1={visible ? x(at) : 0}
                x2={visible ? x(at) : 0}
                y2={height}
              />
            );
          })}
        </>
      ),
    [size, model, scale, limits, area, x, y, width, height, start, end, picture],
  );

  return (
    <>
      {arrange("frame", {
        scale: (
          <div {...part("scale")} aria-hidden="true">
            {scale.ticks.map((tick) => (
              <span key={tick} {...part("level")} style={given({ y: 1 - scale.share(tick) })}>
                {write(tick)}
              </span>
            ))}
          </div>
        ),
        plot: (
          <div
            {...part("plot")}
            ref={setPlot}
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-describedby={descriptionId}
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={stops.length - 1}
            aria-valuenow={cursor.spoken}
            aria-valuetext={spoken && sayReading(readingAt(spoken), message)}
            {...cursor.handlers}
          >
            {arrange("plot", {
              names: model.events.length + model.stretches.length > 0 && (
                <div {...part("names")}>
                  {named.map(({ note, from, room }) => (
                    <span
                      key={note.id}
                      {...part("name", { status: note.status })}
                      style={given({ x: from / width, room: room / width })}
                    >
                      {note.label}
                    </span>
                  ))}
                </div>
              ),
              drawing: (
                <svg
                  {...part("drawing")}
                  ref={drawing}
                  viewBox={size && `0 0 ${width} ${height}`}
                  aria-hidden="true"
                >
                  {still}
                  {read && size && (
                    <>
                      <line
                        {...part("cursor")}
                        y2={height}
                        style={given({ x: x(read.at) / width })}
                      />
                      {model.series.map(({ id, paint, status, points }, index) => {
                        const value = read.values[index];
                        if (value === null || value === undefined) return undefined;
                        const point = closest(points, read.at);
                        return (
                          <circle
                            key={id}
                            {...part("dot", { status })}
                            style={given({
                              series: paint,
                              x: x(point?.at ?? read.at) / width,
                              y: y((point?.base ?? 0) + value) / height,
                            })}
                          />
                        );
                      })}
                    </>
                  )}
                </svg>
              ),
              limits:
                size &&
                limitNames(
                  limits.map((limit) => {
                    const text = `${limit.label} ${writeFigure(limit.value, measured, locale)}`;
                    return { limit, text, wide: roughWidth(text, fontSize) + lineHeight / 2 };
                  }),
                  {
                    x,
                    y,
                    width,
                    high: lineHeight,
                    series: model.series,
                    events: model.events,
                  },
                ).map(({ limit: { id, status }, text, across, top }) => (
                  <span
                    key={id}
                    {...part("name", { status })}
                    style={given({ x: across, y: top / height })}
                  >
                    {text}
                  </span>
                )),
            })}
          </div>
        ),
        times: (
          <div {...part("times")} aria-hidden="true">
            {moments.map(({ instant, text, at }) => (
              <span key={instant} {...part("moment")} style={given({ x: at / width })}>
                {text}
              </span>
            ))}
          </div>
        ),
      })}
      <ReadingTip
        definition={lineChart}
        reading={reading}
        place={place}
        side="right"
        align="start"
        onClose={cursor.close}
      />
    </>
  );
}

/** The line of one series, with its area and the dots that stand for themselves. */
function Course({
  series: { paint, status, points },
  area,
  x,
  y,
  width,
  height,
  start,
  end,
}: {
  readonly series: Drawn;
  readonly area: boolean;
  readonly x: (at: number) => number;
  readonly y: (value: number) => number;
  readonly width: number;
  readonly height: number;
  readonly start: number;
  readonly end: number;
}) {
  const kept = thinned(points, width);
  const known = ({ value }: Point) => value !== null;
  const top = ({ base, value }: Point) => y(base + (value ?? 0));
  const inside = kept.filter((point) => known(point) && point.at >= start && point.at <= end);
  const latest = inside.at(-1);
  if (!kept.some(known))
    return <g {...part("series", { status })} style={given({ series: paint })} />;
  return (
    <g {...part("series", { status })} style={given({ series: paint })}>
      {/* A drawing in the drawing cuts what lies outside of the time, without needing an id. */}
      <svg
        aria-hidden="true"
        y={-edge}
        width={width}
        height={height + 2 * edge}
        viewBox={`0 ${-edge} ${width} ${height + 2 * edge}`}
        overflow="hidden"
      >
        {area && (
          <path
            {...part("area")}
            d={
              areaPath<Point>()
                .defined(known)
                .x(({ at }) => x(at))
                .y0(({ base }) => y(base))
                .y1(top)
                .digits(2)(kept) ?? ""
            }
          />
        )}
        <path
          {...part("line")}
          d={
            linePath<Point>()
              .defined(known)
              .x(({ at }) => x(at))
              .y(top)
              .digits(2)(kept) ?? ""
          }
        />
      </svg>
      {inside
        .filter((point) => point === latest || point.alone)
        .map((point) => (
          <circle key={point.at} {...part("dot")} cx={x(point.at)} cy={top(point)} />
        ))}
    </g>
  );
}

/** The place of an instant among those in order: the entry that is nearest to it. */
function nearest(entries: readonly { readonly at: number }[], instant: number): number | undefined {
  let [low, high] = [0, entries.length - 1];
  if (high < 0) return undefined;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if ((entries[middle]?.at ?? 0) <= instant) low = middle;
    else high = middle;
  }
  const distance = (index: number) => Math.abs((entries[index]?.at ?? 0) - instant);
  return distance(high) < distance(low) ? high : low;
}

function closest(points: readonly Point[], instant: number): Point | undefined {
  const index = nearest(points, instant);
  return index === undefined ? undefined : points[index];
}

interface LimitName {
  readonly limit: NonNullable<LineChartProps["limits"]>[number];
  readonly text: string;
  readonly wide: number;
}

interface Drawing {
  readonly x: (at: number) => number;
  readonly y: (value: number) => number;
  readonly width: number;
  readonly high: number;
  readonly series: readonly { readonly points: readonly Point[] }[];
  readonly events: readonly { readonly start: number }[];
}

/**
 * The names of limits stand at the end, above their lines. Where a series runs through that place
 * they stand below or further to the start: wherever the least lies under them.
 */
function limitNames(names: readonly LimitName[], { x, y, width, high, series, events }: Drawing) {
  /** How much of the place a series or another line runs through, in steps of a few pixels. */
  const covered = (left: number, top: number, wide: number) => {
    const near = 4;
    const within = (at: number, from: number, length: number) => at > from && at < from + length;
    const others = names.filter(({ limit }) => within(y(limit.value), top, high)).length;
    const beside = events.filter(({ start }) => within(x(start), left, wide)).length;
    let steps = (others * wide) / near + (beside * high) / near;
    for (const { points } of series) {
      for (let across = left; across <= left + wide; across += near) {
        const next = points.findIndex(({ at }) => x(at) >= across);
        const [a, b] = [points[next - 1] ?? points[next], points[next]];
        if (!a || !b || a.value === null || b.value === null) continue;
        const [from, to] = [x(a.at), x(b.at)];
        const share = to > from ? (across - from) / (to - from) : 1;
        const height =
          y((a.base ?? 0) + a.value) * (1 - share) + y((b.base ?? 0) + b.value) * share;
        if (height > top - near && height < top + high + near) steps++;
      }
    }
    return steps;
  };
  const taken: { readonly left: number; readonly right: number; readonly top: number }[] = [];
  return names.flatMap(({ limit, text, wide }) => {
    const at = y(limit.value);
    const places = [1, 0, 0.75, 0.25, 0.5].flatMap((across) =>
      [at - high, at + 2].map((top) => {
        const left = across * (width - wide);
        return { across, top, left, right: left + wide };
      }),
    );
    const free = places.filter(
      ({ left, right, top }) =>
        top >= 0 &&
        taken.every(
          (other) =>
            Math.abs(other.top - top) >= high || other.right <= left || other.left >= right,
        ),
    );
    const [best] = free
      .map((place) => ({ ...place, steps: covered(place.left, place.top, wide) }))
      .sort((a, b) => a.steps - b.steps);
    if (!best) return [];
    taken.push(best);
    return [{ limit, text, across: best.across, top: best.top }];
  });
}
