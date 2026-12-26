"use client";

import {
  partAttributes,
  rootAttributes,
  type TimelineProps,
  timeline,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { instantOf, isWholeDay } from "../../dates/moments.ts";
import { untilMidnight, writeDay } from "../../dates/relative.ts";
import { useNow } from "../../dates/use-now.ts";
import {
  HiddenText,
  useArrange,
  useLivery,
  useMessages,
  useOrder,
  useTimeZone,
} from "../../foundation/index.ts";
import { Failure } from "../../lists/failure.tsx";
import { Nothing } from "../../lists/nothing.tsx";
import { Icon } from "../icon/Icon.tsx";
import { Identity } from "../identity/Identity.tsx";
import { Link } from "../link/Link.tsx";
import { Skeleton } from "../skeleton/Skeleton.tsx";
import { Time } from "../time/Time.tsx";

type Entry = TimelineProps["items"][number];

export function Timeline(props: TimelineProps) {
  const { items, busy, empty, error, onRetry, ref } = withDefaults(timeline, props);
  const message = useMessages(timeline);
  const moments = useMoments(items);
  const [list, order] = useOrder<HTMLOListElement>(items);
  return (
    <div {...rootAttributes(timeline, { busy })} aria-busy={busy || undefined} ref={ref}>
      {error && (
        <div {...partAttributes(timeline, "problem")}>
          <Failure whole={items.length === 0} busy={busy} onRetry={onRetry}>
            {error}
          </Failure>
        </div>
      )}
      {items.length > 0 && (
        // biome-ignore lint/a11y/noRedundantRoles: Safari forgets the role of a list without bullets
        <ol {...partAttributes(timeline, "list")} role="list" ref={list}>
          {items.map((entry, index) => (
            <TimelineEntry key={entry.id} hasTime={false} {...entry} {...moments[index]} />
          ))}
        </ol>
      )}
      {order}
      {items.length === 0 && busy && !error && <Skeleton shape="rows" count={3} />}
      {items.length === 0 && !busy && !error && (
        <Nothing words={message("nothing")}>{empty}</Nothing>
      )}
    </div>
  );
}

interface Moment {
  /** The words for its day, when it is another one than that of the entry before. */
  readonly day?: string;
  /** Whether there is more to say than the day. */
  readonly hasTime: boolean;
}

function useMoments(items: readonly Entry[]): readonly Moment[] {
  const { locale } = useLivery();
  const zone = useTimeZone();
  const now = useNow(0, (moment) => untilMidnight(moment, zone));
  let last: string | undefined;
  return items.map(({ at }): Moment => {
    if (at === undefined) return { hasTime: false };
    const instant = instantOf(at, zone);
    // What cannot be read as a moment is shown as it is.
    if (Number.isNaN(instant)) return { hasTime: true };
    const hasTime = !isWholeDay(at);
    const day = writeDay(instant, now, locale, zone);
    if (day === last) return { hasTime };
    last = day;
    return { day, hasTime };
  });
}

function TimelineEntry({
  label,
  at,
  day,
  by,
  description,
  status,
  icon,
  href,
  unread = false,
  hasTime,
}: Entry & Moment) {
  const message = useMessages(timeline);
  const arrange = useArrange(timeline);
  const sign = icon ?? status;
  return (
    <li {...partAttributes(timeline, "entry", { status, unread })}>
      {arrange("entry", {
        day: day && (
          <time {...partAttributes(timeline, "day")} dateTime={at} suppressHydrationWarning>
            {day}
          </time>
        ),
        mark: (
          <span {...partAttributes(timeline, "mark")} aria-hidden="true">
            {sign && <Icon name={sign} />}
          </span>
        ),
        label: (
          <span {...partAttributes(timeline, "label")}>
            {unread && <HiddenText>{message("unread")} </HiddenText>}
            {href === undefined ? (
              label
            ) : (
              <Link href={href} emphasis="quiet">
                {label}
              </Link>
            )}
          </span>
        ),
        by: by && (
          <span {...partAttributes(timeline, "by")}>
            <Identity label={by.label} kind={by.kind} picture={by.picture} />
          </span>
        ),
        time: at && hasTime && (
          <span {...partAttributes(timeline, "time")}>
            <Time at={at} format="time" />
          </span>
        ),
        description: description && (
          <div {...partAttributes(timeline, "description")}>{description}</div>
        ),
      })}
    </li>
  );
}
