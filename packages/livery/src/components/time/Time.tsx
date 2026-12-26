"use client";

import {
  rootAttributes,
  type TimeProps,
  time,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import type { ComponentProps } from "react";
import { dateFormat, instantOf, isWholeDay } from "../../dates/moments.ts";
import { writeRelative } from "../../dates/relative.ts";
import { useNow } from "../../dates/use-now.ts";
import { useLivery, useTimeZone, useTrigger } from "../../foundation/index.ts";
import { Tip } from "../tooltip/Tooltip.tsx";

type Format = "exact" | "day" | "time";

const written: Readonly<Record<Format, Intl.DateTimeFormatOptions>> = {
  exact: { dateStyle: "medium", timeStyle: "short" },
  day: { dateStyle: "medium" },
  time: { timeStyle: "short" },
};

export function Time(props: TimeProps) {
  const { at, format, ref } = withDefaults(time, props);
  const { locale } = useLivery();
  const zone = useTimeZone();
  const instant = instantOf(at, zone);
  const isDay = isWholeDay(at);
  const attributes = rootAttributes(time, { format });

  // A project that gives something else sees it on the page, and the page still works.
  if (Number.isNaN(instant)) {
    return (
      <time {...attributes} ref={ref}>
        {at}
      </time>
    );
  }
  if (format === "relative") return <RelativeTime {...{ at, instant, isDay, attributes, ref }} />;
  // A day has no time that could be shown.
  const options = written[isDay ? "day" : format];
  return (
    // A server may write a moment in other words than the browser. They stay until it changes.
    <time {...attributes} ref={ref} dateTime={at} suppressHydrationWarning>
      {dateFormat(locale, zone, options).format(instant)}
    </time>
  );
}

function RelativeTime({
  at,
  instant,
  isDay,
  attributes,
  ref,
}: Pick<TimeProps, "at" | "ref"> & {
  readonly instant: number;
  readonly isDay: boolean;
  readonly attributes: ReturnType<typeof rootAttributes>;
}) {
  const { locale } = useLivery();
  const zone = useTimeZone();
  const now = useNow(
    instant,
    (moment) => writeRelative(instant, moment, isDay, locale, zone).until,
  );
  const { text } = writeRelative(instant, now, isDay, locale, zone);
  const exact = dateFormat(
    locale,
    zone,
    isDay ? { dateStyle: "full" } : { dateStyle: "full", timeStyle: "long" },
  ).format(instant);
  return (
    <Tip text={exact} known={{ named: false, still: true }}>
      <Explained {...{ at, attributes, ref }}>{text}</Explained>
    </Tip>
  );
}

/** The element that the tooltip is about. It takes the tooltip itself, as a button does. */
function Explained({
  at,
  attributes,
  ref,
  children,
}: Pick<TimeProps, "at" | "ref"> & {
  readonly attributes: ReturnType<typeof rootAttributes>;
  readonly children: string;
}) {
  const { type: _, ...trigger } = useTrigger(ref);
  return (
    <time
      {...(trigger as ComponentProps<"time">)}
      {...attributes}
      dateTime={at}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: people without a pointer want to know the exact moment as well
      tabIndex={0}
      suppressHydrationWarning
    >
      {children}
    </time>
  );
}
