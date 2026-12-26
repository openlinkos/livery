import { scaleLinear } from "d3-scale";
import { curveMonotoneX, line } from "d3-shape";
import { type KeyboardEvent, type PointerEvent, useEffect, useId, useRef, useState } from "react";

function useWidth() {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const size = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry?.contentRect.width ?? 0)),
    );
    size.observe(element);
    return () => size.disconnect();
  }, []);
  return [box, width] as const;
}

/** Moments at round steps, as many as have room. */
function ticksOf(from: number, to: number, room: number) {
  const hour = 3_600_000;
  const steps = [1, 2, 3, 4, 6, 12, 24, 48, 72, 120, 168, 240].map((hours) => hours * hour);
  const step = steps.find((one) => (to - from) / one <= room) ?? steps[steps.length - 1] ?? hour;
  const ticks: number[] = [];
  for (let tick = Math.ceil(from / step) * step; tick <= to; tick += step) ticks.push(tick);
  return ticks;
}

const colour = (index: number) => `var(--data-${(index % 6) + 1})`;

export interface LineChartProps {
  times: number[];
  series: { key: string; label: string; values: (number | null)[] }[];
  /** Stretches without values, drawn as a red ground. */
  gaps?: { from: number; to: number }[];
  gapLabel?: string;
  /** From this moment on the values are expected and not measured. They are drawn thinner, after a line. */
  expectedFrom?: number;
  label: string;
  height?: number;
  /** What is said in the place of the chart when there is no value to draw. */
  none?: string;
  write: (value: number) => string;
  writeTime: (time: number) => string;
  writeTick: (time: number) => string;
}

/** The place of a chart that has nothing to draw. It is as high as the chart will be. */
const nothing = (height: number, words = "–") => (
  <p className="ledger-chart-none" style={{ height }}>
    {words}
  </p>
);

/** Values over time, one line for each series. The names stand over it with their colours. */
export function LineChart(props: LineChartProps) {
  const drawn = props.series.some((one) => one.values.some((value) => value !== null));
  return drawn ? <LinePlot {...props} /> : nothing(props.height ?? 220, props.none);
}

function LinePlot({
  times,
  series,
  gaps = [],
  gapLabel,
  expectedFrom,
  label,
  height = 220,
  write,
  writeTime,
  writeTick,
}: LineChartProps) {
  const [box, width] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const clip = useId();
  const values = series.flatMap((one) => one.values).filter((one): one is number => one !== null);
  const first = times[0] ?? 0;
  const last = times[times.length - 1] ?? 1;
  const y = scaleLinear([Math.min(...values), Math.max(...values)], [height - 26, 10]).nice(4);
  const marks = y.ticks(4);
  const left = Math.max(...marks.map((mark) => write(mark).length)) * 6.9 + 12;
  const x = scaleLinear([first, last], [left, Math.max(left + 1, width - 4)]);
  const path = line<number | null>()
    .defined((value) => value !== null)
    .x((_, index) => x(times[index] ?? 0))
    .y((value) => y(value ?? 0))
    .curve(curveMonotoneX);
  const nearest = (clientX: number, element: Element) => {
    const time = x.invert(clientX - element.getBoundingClientRect().left);
    return Math.max(
      0,
      Math.min(
        times.length - 1,
        Math.round(((time - first) / (last - first)) * (times.length - 1)),
      ),
    );
  };
  const step = (event: KeyboardEvent) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!way) return;
    event.preventDefault();
    setAt((now) =>
      Math.max(
        0,
        Math.min(
          times.length - 1,
          now === null ? times.length - 1 : now + way * (event.shiftKey ? 10 : 1),
        ),
      ),
    );
  };
  const time = at === null ? undefined : times[at];
  const inGap = time !== undefined && gaps.some((gap) => time > gap.from && time < gap.to);
  const split = expectedFrom === undefined ? undefined : x(expectedFrom);
  return (
    <div className="ledger-chart">
      {series.length > 1 && (
        <ul className="ledger-chart-key">
          {series.map((one, index) => (
            <li key={one.key} style={{ "--key": colour(index) } as object}>
              {one.label}
            </li>
          ))}
        </ul>
      )}
      {/* The drawing answers to the pointer and the arrow keys. */}
      <div
        ref={box}
        className="ledger-plot"
        role="img"
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys go along the values.
        tabIndex={0}
        style={{ height }}
        onPointerMove={(event: PointerEvent) => setAt(nearest(event.clientX, event.currentTarget))}
        onPointerLeave={() => setAt(null)}
        onKeyDown={step}
        onBlur={() => setAt(null)}
      >
        {width > 0 && (
          <svg width={width} height={height} aria-hidden="true">
            {marks.map((mark) => (
              <g key={mark}>
                <line className="ledger-plot-line" x1={left} x2={width} y1={y(mark)} y2={y(mark)} />
                <text className="ledger-plot-word" x={left - 10} y={y(mark) + 4} textAnchor="end">
                  {write(mark)}
                </text>
              </g>
            ))}
            {ticksOf(first, last, Math.max(2, (width - left) / 92)).map((tick) => (
              <text
                key={tick}
                className="ledger-plot-word"
                x={x(tick)}
                y={height - 4}
                textAnchor={x(tick) < left + 20 ? "start" : x(tick) > width - 24 ? "end" : "middle"}
              >
                {writeTick(tick)}
              </text>
            ))}
            {gaps.map((gap) => (
              <g key={gap.from}>
                <rect
                  className="ledger-plot-gap"
                  x={x(gap.from)}
                  width={Math.max(2, x(gap.to) - x(gap.from))}
                  y={10}
                  height={height - 36}
                />
                <rect
                  className="ledger-plot-gap-foot"
                  x={x(gap.from)}
                  width={Math.max(2, x(gap.to) - x(gap.from))}
                  y={height - 28}
                  height={2}
                />
              </g>
            ))}
            {split !== undefined && (
              <>
                <clipPath id={`${clip}-known`}>
                  <rect x={0} y={0} width={split} height={height} />
                </clipPath>
                <clipPath id={`${clip}-expected`}>
                  <rect x={split} y={0} width={Math.max(0, width - split)} height={height} />
                </clipPath>
                <line className="ledger-plot-now" x1={split} x2={split} y1={10} y2={height - 26} />
              </>
            )}
            <g className="ledger-plot-lines">
              {series.map((one, index) => (
                <g key={one.key} style={{ stroke: colour(index) }}>
                  <path
                    d={path(one.values) ?? ""}
                    clipPath={split === undefined ? undefined : `url(#${clip}-known)`}
                  />
                  {split !== undefined && (
                    <path
                      data-expected
                      d={path(one.values) ?? ""}
                      clipPath={`url(#${clip}-expected)`}
                    />
                  )}
                </g>
              ))}
            </g>
            {at !== null && time !== undefined && (
              <g>
                <line
                  className="ledger-plot-cursor"
                  x1={x(time)}
                  x2={x(time)}
                  y1={10}
                  y2={height - 26}
                />
                {series.map((one, index) => {
                  const value = one.values[at];
                  return value === null || value === undefined ? null : (
                    <circle
                      key={one.key}
                      className="ledger-plot-point"
                      cx={x(time)}
                      cy={y(value)}
                      r={4}
                      fill={colour(index)}
                    />
                  );
                })}
              </g>
            )}
          </svg>
        )}
        {at !== null && time !== undefined && (
          <div
            className="ledger-tip ledger-plot-tip"
            role="status"
            data-side={x(time) > width / 2 ? "end" : undefined}
            style={{ left: x(time) }}
          >
            <time>{writeTime(time)}</time>
            {inGap && gapLabel ? (
              <strong>{gapLabel}</strong>
            ) : (
              series.map((one, index) => {
                const value = one.values[at];
                return (
                  <span key={one.key} style={{ "--key": colour(index) } as object}>
                    {one.label}
                    <b>{value === null || value === undefined ? "–" : write(value)}</b>
                  </span>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export interface BarChartProps {
  bars: { from: number; values: number[] }[];
  /** The names of the parts, from the foot of a bar to its top. */
  parts: string[];
  label: string;
  height?: number;
  /** What is said in the place of the chart when there is nothing to draw. */
  none?: string;
  write: (value: number) => string;
  writeTime: (time: number) => string;
  writeTick: (time: number) => string;
}

/** How much there was in each stretch of time, with the parts it is made of one on another. */
export function BarChart(props: BarChartProps) {
  const drawn = props.bars.some((bar) => bar.values.some((value) => value > 0));
  return drawn ? <BarPlot {...props} /> : nothing(props.height ?? 228, props.none);
}

function BarPlot({ bars, parts, label, height = 228, write, writeTime, writeTick }: BarChartProps) {
  const [box, width] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const wholes = bars.map((bar) => bar.values.reduce((sum, value) => sum + value, 0));
  const y = scaleLinear([0, Math.max(...wholes, 1)], [0, height - 32]).nice(4);
  const marks = y.ticks(4);
  const left = Math.max(...marks.map((mark) => write(mark).length)) * 6.9 + 12;
  const room = Math.max(1, (width - left) / bars.length);
  const every = Math.max(1, Math.ceil(64 / room));
  const step = (event: KeyboardEvent) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!way) return;
    event.preventDefault();
    setAt((now) =>
      Math.max(0, Math.min(bars.length - 1, now === null ? bars.length - 1 : now + way)),
    );
  };
  const current = at === null ? undefined : bars[at];
  return (
    <div className="ledger-chart">
      <ul className="ledger-chart-key" data-square>
        {parts.map((part, index) => (
          <li key={part} style={{ "--key": colour(index) } as object}>
            {part}
          </li>
        ))}
      </ul>
      {/* The drawing answers to the pointer and the arrow keys. */}
      <div
        ref={box}
        className="ledger-plot"
        role="img"
        aria-label={label}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys go from bar to bar.
        tabIndex={0}
        style={{ height }}
        onKeyDown={step}
        onBlur={() => setAt(null)}
        onPointerLeave={() => setAt(null)}
      >
        {width > 0 && (
          <>
            {marks.map((mark) => (
              <span
                key={mark}
                className="ledger-bars-mark"
                data-foot={mark === 0 || undefined}
                style={{ bottom: 24 + y(mark), "--left": `${left}px` } as object}
              >
                {write(mark)}
              </span>
            ))}
            <div className="ledger-bars" style={{ left }}>
              {bars.map((bar, index) => (
                <span
                  key={bar.from}
                  data-at={at === index || undefined}
                  onPointerEnter={() => setAt(index)}
                >
                  <i style={{ "--turn": index } as object}>
                    {bar.values.map(
                      (value, part) =>
                        // A value above zero is at least a line, and zero is nothing.
                        value > 0 && (
                          <b
                            key={parts[part]}
                            style={{ height: y(value), background: colour(part) }}
                          />
                        ),
                    )}
                  </i>
                  {index % every === Math.floor(every / 2) && <small>{writeTick(bar.from)}</small>}
                </span>
              ))}
            </div>
            {at !== null && current && (
              <div
                className="ledger-tip ledger-plot-tip"
                role="status"
                data-side={at > bars.length / 2 ? "end" : undefined}
                style={{ left: left + room * (at + 0.5) }}
              >
                <time>{writeTime(current.from)}</time>
                {parts.map((part, index) => (
                  <span key={part} data-square style={{ "--key": colour(index) } as object}>
                    {part}
                    <b>{write(current.values[index] ?? 0)}</b>
                  </span>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
