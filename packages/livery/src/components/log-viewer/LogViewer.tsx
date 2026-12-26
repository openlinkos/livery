"use client";

import {
  type LogLine,
  type LogViewerProps,
  logViewer,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useVirtualizer } from "@tanstack/react-virtual";
import { type KeyboardEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { dateFormat, instantOf } from "../../dates/moments.ts";
import {
  HiddenText,
  isOfInputMethod,
  KeepsOrder,
  useArrange,
  useLivery,
  useMessages,
  useTimeZone,
} from "../../foundation/index.ts";
import { Failure } from "../../lists/failure.tsx";
import { Nothing } from "../../lists/nothing.tsx";
import { Button } from "../button/Button.tsx";
import { CopyButton } from "../copy-button/CopyButton.tsx";
import { Icon } from "../icon/Icon.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";
import { SearchInput } from "../search-input/SearchInput.tsx";
import { Skeleton } from "../skeleton/Skeleton.tsx";
import { pieces, useFound } from "./find.ts";
import { plainText } from "./plain-text.ts";

/** Still at the end: less than about a line away from it, in pixels. */
const nearEnd = 16;
/** Close enough to the first line to fetch earlier ones, in pixels. */
const nearStart = 200;
const noLines: readonly LogLine[] = [];
const heightOf = (element: Element) => element.getBoundingClientRect().height;

export function LogViewer(props: LogViewerProps) {
  const { label, live, startAt, onLoadMore, busy, error, onRetry, empty, actions, ref } =
    withDefaults(logViewer, props);
  // A project that has not fetched anything yet gives nothing, whatever the types say.
  const lines = props.lines ?? noLines;
  const message = useMessages(logViewer);
  const arrange = useArrange(logViewer);
  const time = useTime();

  const scroll = useRef<HTMLDivElement>(null);
  // How high a line is that does not wrap. A style decides it, and what is wrong here by a little
  // moves what a person reads when many lines come in above.
  const lineHeight = useRef(22);
  const virtual = useVirtualizer({
    count: lines.length,
    getScrollElement: () => scroll.current,
    estimateSize: () => lineHeight.current,
    // To a fraction of a pixel. Rounded, a few lines above the view are enough to move it.
    measureElement: heightOf,
    getItemKey: (index) => lines[index]?.id ?? index,
    overscan: 12,
    // What a person reads stays in place, whatever is added or dropped at the start.
    anchorTo: "end",
    followOnAppend: live,
    scrollEndThreshold: nearEnd,
  });

  // The last line that was there when a person left the end, or null at the end.
  const [left, setLeft] = useState<string | null>(null);
  const askedAt = useRef<string>(undefined);
  const look = () => {
    const box = scroll.current;
    if (!box) return;
    const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight <= nearEnd;
    setLeft((left) => (atEnd ? null : (left ?? lines.at(-1)?.id ?? null)));
    const first = lines[0]?.id;
    // Once for each first line, or a log that is short would ask without end.
    if (!onLoadMore || busy || first === undefined || askedAt.current === first) return;
    if (box.scrollTop > nearStart) return;
    askedAt.current = first;
    onLoadMore();
  };

  useLayoutEffect(() => {
    const heights = [...(scroll.current?.querySelectorAll("[data-index]") ?? [])].map(heightOf);
    if (heights.length > 0) lineHeight.current = Math.min(...heights) || lineHeight.current;
  });

  const started = useRef(false);
  const hasLines = lines.length > 0;
  useLayoutEffect(() => {
    if (!hasLines || started.current) return;
    started.current = true;
    if (live || startAt === "last") virtual.scrollToEnd();
  }, [hasLines, live, startAt, virtual]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: what is in view changes with the lines
  useLayoutEffect(() => {
    // After the lines have their real height, and have been scrolled to their place.
    const frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [lines, busy, onLoadMore === undefined]);

  const unseen = useMemo(
    () => (left === null ? 0 : lines.length - 1 - lines.findLastIndex(({ id }) => id === left)),
    [lines, left],
  );
  const toEnd = () => {
    virtual.scrollToEnd();
    // The button goes away.
    scroll.current?.focus({ preventScroll: true });
  };

  // Finding. The browser cannot: most lines are not in the page.
  const tools = useRef<HTMLDivElement>(null);
  const [words, setWords] = useState("");
  const found = useFound(lines, words);
  const [marked, setMarked] = useState<string>();
  const [soughtFor, setSoughtFor] = useState(words);
  const markedAt = found.findIndex((place) => lines[place]?.id === marked);
  const show = (at: number) => {
    const place = found[at];
    if (place === undefined) return;
    setMarked(lines[place]?.id);
    virtual.scrollToIndex(place, { align: "center" });
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: only new words start a new search
  useLayoutEffect(() => {
    if (words === soughtFor) return;
    setSoughtFor(words);
    // The newest that is not below the view: in a log one looks back.
    const bottom = virtual.range?.endIndex ?? lines.length;
    const newest = found.findLastIndex((place) => place <= bottom);
    show(Math.max(newest, 0));
  }, [found]);
  const step = (by: 1 | -1) => {
    if (found.length === 0) return;
    const from = markedAt >= 0 ? markedAt : by > 0 ? -1 : 0;
    show((from + by + found.length) % found.length);
  };
  const onFindKey = (event: KeyboardEvent) => {
    if (isOfInputMethod(event)) return;
    // On its buttons, Enter presses the button.
    if (!(event.target instanceof HTMLInputElement)) return;
    if (event.key === "Enter") step(event.shiftKey ? -1 : 1);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key.toLowerCase() !== "f" || !(event.ctrlKey || event.metaKey) || event.altKey)
      return;
    event.preventDefault();
    tools.current?.querySelector("input")?.select();
  };

  const allLines = () =>
    lines
      .map((line) => [line.at, line.source, plainText(line)].filter(Boolean).join(" "))
      .join("\n");

  const drawnLines = useRef<HTMLDivElement>(null);
  const drawn = virtual.getVirtualItems();
  const line = (current: LogLine, index: number) => {
    const { id, status = "neutral", source } = current;
    const isMarked = words !== "" && id === marked;
    return (
      <div
        key={id}
        {...partAttributes(logViewer, "line", { status, highlighted: isMarked })}
        ref={virtual.measureElement}
        data-index={index}
      >
        {arrange("line", {
          mark: status !== "neutral" && (
            <span {...partAttributes(logViewer, "mark")}>
              <Icon name={status} />
              <HiddenText>{message(status)}</HiddenText>
            </span>
          ),
          time: current.at !== undefined && (
            <time
              {...partAttributes(logViewer, "time")}
              dateTime={current.at}
              title={time.whole(current.at)}
            >
              {time.short(current.at)}
            </time>
          ),
          source: source !== undefined && (
            <span {...partAttributes(logViewer, "source")}>{source}</span>
          ),
          text: (
            <span {...partAttributes(logViewer, "text")}>
              {pieces(plainText(current), words).map((piece, place) =>
                place % 2 === 0 ? (
                  piece
                ) : (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a piece is its place
                  <mark key={place} {...partAttributes(logViewer, "match")}>
                    {piece}
                  </mark>
                ),
              )}
            </span>
          ),
        })}
      </div>
    );
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it hears a shortcut from anything in it
    <div {...rootAttributes(logViewer, { live, startAt })} ref={ref} onKeyDown={onKey}>
      <div role="status">
        <HiddenText>{busy && !hasLines && message("loading")}</HiddenText>
      </div>
      {arrange("root", {
        tools: (
          <div {...partAttributes(logViewer, "tools")} ref={tools}>
            {arrange("tools", {
              find: (
                // biome-ignore lint/a11y/noStaticElementInteractions: it hears the keys of the field
                <span {...partAttributes(logViewer, "find")} onKeyDown={onFindKey}>
                  <SearchInput
                    label={message("find")}
                    placeholder={message("find")}
                    value={words}
                    onValueChange={setWords}
                  />
                </span>
              ),
              found: words !== "" && (
                <span {...partAttributes(logViewer, "found")}>
                  <span role="status">
                    {found.length === 0
                      ? message("noMatch")
                      : message("found", { current: markedAt + 1, count: found.length })}
                  </span>
                  <IconButton
                    icon="chevron-up"
                    label={message("previous")}
                    disabled={found.length === 0}
                    onPress={() => step(-1)}
                  />
                  <IconButton
                    icon="chevron-down"
                    label={message("next")}
                    disabled={found.length === 0}
                    onPress={() => step(1)}
                  />
                </span>
              ),
              actions: (
                <span {...partAttributes(logViewer, "actions")}>
                  <CopyButton label={message("copy")} text={hasLines ? allLines : ""} />
                  {actions}
                </span>
              ),
            })}
          </div>
        ),
        problem: error && (
          <div {...partAttributes(logViewer, "problem")}>
            <Failure whole={!hasLines} busy={busy} onRetry={onRetry}>
              {error}
            </Failure>
          </div>
        ),
        scroll: (
          <div
            {...partAttributes(logViewer, "scroll")}
            ref={scroll}
            onScroll={look}
            role="log"
            aria-label={label}
            // Reading out every line as it comes would leave no room for anything else.
            aria-live="off"
            aria-busy={busy || undefined}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls has to be reachable
            tabIndex={0}
          >
            {busy && hasLines && (
              <div {...partAttributes(logViewer, "earlier")}>{message("earlier")}</div>
            )}
            {busy && !hasLines && !error && (
              // The log says it itself.
              <div {...partAttributes(logViewer, "loading")} aria-hidden="true">
                <Skeleton shape="text" count={6} />
              </div>
            )}
            {!hasLines && !busy && !error && <Nothing words={message("nothing")}>{empty}</Nothing>}
            {hasLines && (
              <div
                ref={drawnLines}
                style={{
                  paddingBlockStart: drawn[0]?.start ?? 0,
                  paddingBlockEnd: virtual.getTotalSize() - (drawn.at(-1)?.end ?? 0),
                }}
              >
                {drawn.map(({ index }) => {
                  const current = lines[index];
                  return current && line(current, index);
                })}
                <KeepsOrder list={drawnLines} of={lines} scrolls still />
              </div>
            )}
          </div>
        ),
        jump: left !== null && (
          <span {...partAttributes(logViewer, "jump")}>
            <Button icon="down" onPress={toEnd}>
              {unseen > 0 ? message("newLines", { count: unseen }) : message("toEnd")}
            </Button>
          </span>
        ),
      })}
    </div>
  );
}

/** The time of a line: the hour with its parts, and the whole date for those who ask. */
function useTime() {
  const { locale } = useLivery();
  const zone = useTimeZone();
  return useMemo(() => {
    const short = dateFormat(locale, zone, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      fractionalSecondDigits: 3,
      hourCycle: "h23",
    });
    const whole = dateFormat(locale, zone, { dateStyle: "full", timeStyle: "long" });
    const write = (format: Intl.DateTimeFormat) => (at: string) => {
      const instant = instantOf(at, zone);
      return Number.isNaN(instant) ? at : format.format(instant);
    };
    return { short: write(short), whole: write(whole) };
  }, [locale, zone]);
}
