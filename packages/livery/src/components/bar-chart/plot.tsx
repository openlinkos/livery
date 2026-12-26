import {
  barChart,
  partAttributes,
  partSelector,
  partVariables,
} from "@openlinkos/livery-spec/runtime";
import { memo, useCallback, useMemo, useState } from "react";
import { type Reading, ReadingTip } from "../../charts/reading.tsx";
import { type ValueScale, valueScale } from "../../charts/scale.ts";
import { fitLabels, roughWidth } from "../../charts/text.ts";
import { useCursor } from "../../charts/use-cursor.ts";
import { useSize } from "../../charts/use-size.ts";
import { ticksBetween } from "../../dates/moments.ts";
import { type Measured, scaleWriter } from "../../foundation/figures.ts";
import {
  KeepsOrder,
  Rolling,
  stillThere,
  useAddress,
  useArrange,
  useLivery,
  useTimeZone,
} from "../../foundation/index.ts";
import type { Entry, Model } from "./model.ts";

const part = (
  name: Exclude<keyof typeof barChart.parts, "root">,
  values: Readonly<Record<string, string | undefined>> = {},
) => partAttributes(barChart, name, values);

const given = (values: Parameters<typeof partVariables<typeof barChart>>[1]) =>
  partVariables(barChart, values);

export function BarPlot({
  label,
  descriptionId,
  model,
  measured,
  max,
  overTime,
  nameOf,
  write,
  readingOf,
  say,
}: {
  readonly label: string;
  readonly descriptionId: string;
  readonly model: Model;
  readonly measured: Measured;
  readonly max: number | undefined;
  readonly overTime: boolean;
  readonly nameOf: (entry: Entry) => string;
  readonly write: (value: number | null) => string;
  readonly readingOf: (entry: Entry) => Reading;
  /** All that is known of an entry, as one sentence. */
  readonly say: (entry: Entry) => string;
}) {
  const { entries, groups, lowest, highest } = model;
  const { locale } = useLivery();
  const zone = useTimeZone();
  const arrange = useArrange(barChart);
  const [measure, size] = useSize();
  const [plot, setPlot] = useState<HTMLElement | null>(null);
  const attach = useCallback(
    (element: HTMLElement | null) => {
      setPlot(element);
      return element ? measure(element) : undefined;
    },
    [measure],
  );

  // Without a scale beside them the bars may use all the room there is.
  const scale = overTime
    ? valueScale({ lowest, highest, max }, measured, 4)
    : fullScale(lowest, Math.max(highest, max ?? 0));

  // A slider has nothing in it for assistive technology. What leads somewhere is a list of links.
  const leads = entries.some(({ href }) => href !== undefined);
  const said = useMemo(() => (leads ? entries.map(say) : []), [leads, entries, say]);
  const stops = {
    // Things stand under each other with the largest first, and of time the latest matters most.
    first: overTime ? entries.length - 1 : 0,
    indexOf: (element: Element) => {
      const index = entriesOf(plot).findIndex((entry) => entry.contains(element));
      return index < 0 ? undefined : index;
    },
    focus: (index: number) => {
      const entry = entriesOf(plot)[index];
      (entry?.querySelector<HTMLElement>(partSelector(barChart, "link")) ?? entry)?.focus();
    },
  };

  const cursor = useCursor({
    stops: leads ? stops : undefined,
    keys: useMemo(() => entries.map(({ id }) => id), [entries]),
    find: (x, y) => {
      const boxes = entryBoxes(plot);
      const outer = plot?.getBoundingClientRect() ?? new DOMRect();
      const middle = ({ left, top, width, height }: DOMRect) =>
        overTime
          ? Math.abs(left + width / 2 - outer.left - x * outer.width)
          : Math.abs(top + height / 2 - outer.top - y * outer.height);
      const [closest] = boxes
        .map((box, index) => ({ index, distance: middle(box) }))
        .sort((a, b) => a.distance - b.distance);
      return closest?.index;
    },
  });
  const read = cursor.index === undefined ? undefined : entries[cursor.index];
  const spoken = entries[cursor.spoken];

  const { index } = cursor;
  const place = useCallback(() => {
    const box = entryBoxes(plot)[index ?? 0] ?? new DOMRect();
    if (overTime) return box;
    // Above the middle of what is drawn, and not of the whole row.
    const bars = entriesOf(plot)[index ?? 0]?.querySelectorAll(partSelector(barChart, "bar"));
    const drawn = [...(bars ?? [])].map((bar) => bar.getBoundingClientRect());
    if (drawn.length === 0) return box;
    const left = Math.min(...drawn.map((bar) => bar.left));
    const right = Math.max(...drawn.map((bar) => bar.right));
    return new DOMRect(left, box.top, right - left, box.height);
  }, [plot, index, overTime]);

  const width = size?.width ?? 0;
  const fontSize = size?.fontSize ?? 12;
  const writeLevel = scaleWriter(scale.to, measured, locale);
  const ticks = useMemo(() => ticksUnder(entries, locale, zone), [entries, locale, zone]);
  const moments = useMemo(
    () => (overTime ? fitLabels((most) => ticks(most, width, fontSize), width) : []),
    [overTime, ticks, width, fontSize],
  );

  return (
    <>
      {arrange("frame", {
        scale: overTime && (
          <div {...part("scale")} aria-hidden="true">
            {scale.ticks.map((tick) => (
              <span key={tick} {...part("level")} style={given({ y: 1 - scale.share(tick) })}>
                {writeLevel(tick)}
              </span>
            ))}
          </div>
        ),
        plot: (
          // biome-ignore lint/a11y/useAriaPropsSupportedByRole: a role that has them is always given
          <div
            {...part("plot")}
            ref={attach}
            aria-label={label}
            aria-describedby={descriptionId}
            role={leads ? "list" : "slider"}
            {...(!leads && {
              tabIndex: 0,
              "aria-orientation": overTime ? "horizontal" : "vertical",
              "aria-valuemin": 0,
              "aria-valuemax": entries.length - 1,
              "aria-valuenow": cursor.spoken,
              "aria-valuetext": spoken && say(spoken),
            })}
            {...cursor.handlers}
          >
            {overTime && (
              // Stretched to the plot, whose size nobody has to know for this.
              <svg
                {...part("grid")}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  vectorEffect="non-scaling-stroke"
                  d={scale.ticks.map((tick) => `M0,${100 * (1 - scale.share(tick))}H100`).join("")}
                />
              </svg>
            )}
            {entries.map((entry, index) => (
              <div
                key={entry.id}
                {...part("entry")}
                {...(leads && { role: "listitem" })}
                // One that leads nowhere can be read all the same.
                {...(leads &&
                  entry.href === undefined && {
                    "aria-label": said[index],
                    tabIndex: index === cursor.spoken ? 0 : -1,
                  })}
                style={given({ tracks: entry.tracks.length })}
              >
                {arrange("entry", {
                  cursor: entry === read && <span {...part("cursor")} />,
                  link: entry.href !== undefined && (
                    <EntryLink
                      href={entry.href}
                      label={said[index]}
                      isStop={index === cursor.spoken}
                    />
                  ),
                  name: !overTime && (
                    // The name of the link says it, and the amount with it.
                    <span {...part("name")} aria-hidden={leads || undefined}>
                      {nameOf(entry)}
                    </span>
                  ),
                  bars: entry.tracks.map((bars, track) => (
                    // The tracks of an entry are its series, which keep their order.
                    <Track
                      key={groups[track]?.id}
                      bars={bars}
                      scale={scale}
                      write={overTime ? undefined : write}
                      silent={leads}
                      amount={
                        entry.tracks.length > 1 ? (entry.amounts[track] ?? null) : entry.total
                      }
                    />
                  )),
                })}
              </div>
            ))}
            <KeepsOrder list={{ current: plot }} of={model} parts={partSelector(barChart, "bar")} />
          </div>
        ),
        times: overTime && (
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
        definition={barChart}
        reading={read && readingOf(read)}
        place={place}
        side={overTime ? "right" : "top"}
        align={overTime ? "start" : "center"}
        onClose={cursor.close}
      />
    </>
  );
}

interface EntryLinkProps {
  readonly href: string;
  readonly label: string | undefined;
  /** Tab goes to one of them. The arrows go to the others. */
  readonly isStop: boolean;
}

/** Lies over an entry. A `memo`, because the cursor draws all entries again. */
const EntryLink = memo(function EntryLink({ href, label, isStop }: EntryLinkProps) {
  const address = useAddress(href);
  return (
    <a
      {...address}
      href={href}
      {...part("link")}
      aria-label={label}
      tabIndex={isStop ? 0 : -1}
      // Moving along the bars with a button held down reads them, and does not carry an address away.
      draggable={false}
    />
  );
});

function Track({
  bars,
  scale,
  amount,
  write,
  silent,
}: {
  readonly bars: Entry["tracks"][number];
  readonly scale: ValueScale;
  readonly amount: number | null;
  readonly write: ((value: number | null) => string) | undefined;
  readonly silent: boolean;
}) {
  return (
    <>
      <span {...part("track")}>
        {bars.map(({ id, status, paint, from, to }) => (
          <span
            key={id}
            {...part("bar", { status })}
            style={given({
              series: paint,
              from: scale.share(Math.min(from, to)),
              to: scale.share(Math.max(from, to)),
              way: to < from ? -1 : 1,
            })}
          />
        ))}
      </span>
      {write && (
        <span {...part("amount")} aria-hidden={silent || undefined}>
          <Rolling value={amount ?? 0} text={write(amount)} />
        </span>
      )}
    </>
  );
}

function fullScale(lowest: number, highest: number): ValueScale {
  const length = highest - lowest || 1;
  return {
    from: lowest,
    to: highest,
    ticks: [],
    share: (value) => (value - lowest) / length,
  };
}

const entriesOf = (plot: HTMLElement | null) =>
  stillThere(plot?.querySelectorAll<HTMLElement>(partSelector(barChart, "entry")) ?? []);

const entryBoxes = (plot: HTMLElement | null) =>
  entriesOf(plot).map((entry) => entry.getBoundingClientRect());

/** Round moments, each under the middle of the interval that it lies in. */
function ticksUnder(entries: readonly Entry[], locale: string, zone: string) {
  const start = entries.find(({ interval }) => interval)?.interval?.[0] ?? 0;
  // The end is the start of an interval that is not shown.
  const end = (entries.findLast(({ interval }) => interval)?.interval?.[1] ?? 0) - 1;
  const ticks = ticksBetween(start, end, locale, zone);
  return (most: number, width: number, fontSize: number) => {
    const used = new Set<number>();
    return ticks(Math.min(most, entries.length)).flatMap(({ instant, label: text }) => {
      const index = entries.findIndex(
        ({ interval }) => interval && instant >= interval[0] && instant < interval[1],
      );
      if (index < 0 || used.has(index)) return [];
      used.add(index);
      const at = ((index + 0.5) / entries.length) * width;
      return [{ instant, text, at, width: roughWidth(text, fontSize) }];
    });
  };
}
