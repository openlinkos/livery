"use client";

import {
  partAttributes,
  partSelector,
  partVariables,
  rootAttributes,
  type StatusStripProps,
  statusStrip,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useCallback, useContext, useId, useMemo, useState } from "react";
import { paint } from "../../charts/paint.ts";
import { type Reading, ReadingTip, sayReading } from "../../charts/reading.tsx";
import { useCursor } from "../../charts/use-cursor.ts";
import { useSize } from "../../charts/use-size.ts";
import { writeBrief, writeInterval } from "../../dates/moments.ts";
import {
  InTable,
  KeepsOrder,
  useArrange,
  useLivery,
  useMessages,
  useTimeZone,
} from "../../foundation/index.ts";
import { Skeleton } from "../skeleton/Skeleton.tsx";
import { countByStatus, type Place, readModel } from "./model.ts";

/** The room for a tick with the ground beside it, in pixels. In less they cannot be told apart. */
const narrowest = 5;

export function StatusStrip(props: StatusStripProps) {
  const { label, items, slots, empty, busy, stale, ref } = withDefaults(statusStrip, props);
  const message = useMessages(statusStrip);
  const arrange = useArrange(statusStrip);
  const { locale } = useLivery();
  const zone = useTimeZone();
  const inTable = useContext(InTable);
  const descriptionId = useId();
  const [measure, size] = useSize();
  const [plot, setPlot] = useState<HTMLElement | null>(null);
  const attach = useCallback(
    (element: HTMLElement | null) => {
      setPlot(element);
      return element ? measure(element) : undefined;
    },
    [measure],
  );

  const most = size ? Math.floor(size.width / narrowest) : Number.POSITIVE_INFINITY;
  const { gaps, places, missing, start, last, distance } = useMemo(
    () => readModel({ items, slots }, most, zone),
    [items, slots, most, zone],
  );
  const total = gaps + places.length;

  const cursor = useCursor({
    keys: useMemo(() => places.map(({ id }) => id), [places]),
    find: (x) => {
      const place = Math.min(total - 1, Math.floor(x * total)) - gaps;
      return place < 0 ? undefined : place;
    },
    // It may stand for more or fewer intervals now.
    nearest: (key) => {
      const place = places.findIndex(({ items: inside }) => inside.some(({ id }) => id === key));
      return place < 0 ? undefined : place;
    },
  });
  const read = cursor.index === undefined ? undefined : places[cursor.index];
  const spoken = places[cursor.spoken];
  const share = ((cursor.index ?? 0) + gaps) / total;
  const place = useCallback(() => {
    const { left, top, width, height } = plot?.getBoundingClientRect() ?? new DOMRect();
    return new DOMRect(left + share * width, top, width / total, height);
  }, [plot, share, total]);

  const write = (count: number) => new Intl.NumberFormat(locale).format(count);
  const say = (_: "reading", { label: text = "", value: status = "" }) =>
    message("reading", { status, text });
  const readingOf = ({ items: inside, start: from, end }: Place): Reading => {
    const [only, ...others] = inside;
    const lines =
      only && others.length === 0
        ? [{ status: only.status, text: only.label || undefined }]
        : countByStatus(inside).map(({ status, count }) => ({ status, text: write(count) }));
    return {
      heading: Number.isNaN(from) ? (only?.start ?? "") : writeInterval(from, end, locale, zone),
      values: lines.map(({ status, text }) => ({
        id: status,
        status,
        value: message(status),
        label: text,
        paint: paint(0, status),
      })),
    };
  };

  const isEmpty = items.length === 0;
  const moments = [start, last].filter(
    (moment, index, both) => !Number.isNaN(moment) && both.indexOf(moment) === index,
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for the controls of a form
    <div
      {...rootAttributes(statusStrip, { busy, stale, empty: isEmpty })}
      ref={ref}
      role="group"
      aria-label={label}
      aria-busy={busy || undefined}
    >
      {!isEmpty && (
        <div id={descriptionId} data-livery-hidden="">
          {[
            ...countByStatus(items).map(({ status, count }) =>
              message("reading", { status: message(status), text: write(count) }),
            ),
            ...(missing > 0 ? [message("gaps", { count: write(missing) })] : []),
            ...(stale ? [message("stale")] : []),
          ].join(", ")}
        </div>
      )}
      {arrange("root", {
        plot: !isEmpty && (
          <div
            {...partAttributes(statusStrip, "plot")}
            ref={attach}
            style={partVariables(statusStrip, { slots: Math.max(slots ?? 0, items.length) })}
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-describedby={descriptionId}
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={places.length - 1}
            aria-valuenow={cursor.spoken}
            aria-valuetext={spoken && sayReading(readingOf(spoken), say)}
            {...cursor.handlers}
          >
            {arrange("plot", {
              cursor: read && (
                <span
                  {...partAttributes(statusStrip, "cursor")}
                  style={partVariables(statusStrip, { x: share, room: 1 / total })}
                />
              ),
              gap: Array.from({ length: gaps }, (_, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: one is like the other
                <span key={index} {...partAttributes(statusStrip, "gap")} />
              )),
              tick: places.map(({ id, status }) => (
                <span key={id} {...partAttributes(statusStrip, "tick", { status })} />
              )),
            })}
            <KeepsOrder
              list={{ current: plot }}
              of={places}
              parts={partSelector(statusStrip, "tick")}
            />
          </div>
        ),
        // Of strips under each other the head of the column says how far they go.
        times: moments.length > 0 && !inTable && (
          <div {...partAttributes(statusStrip, "times")} aria-hidden="true">
            {moments.map((moment) => (
              <span key={moment} {...partAttributes(statusStrip, "moment")}>
                {writeBrief(moment, last - start, distance, locale, zone)}
              </span>
            ))}
          </div>
        ),
        loading: isEmpty && busy && <Skeleton shape="text" count={1} label={label} />,
        empty: isEmpty && !busy && (
          <div {...partAttributes(statusStrip, "empty")}>{empty || message("nothing")}</div>
        ),
      })}
      <ReadingTip
        definition={statusStrip}
        reading={read && readingOf(read)}
        place={place}
        side="top"
        align="center"
        onClose={cursor.close}
      />
    </div>
  );
}
