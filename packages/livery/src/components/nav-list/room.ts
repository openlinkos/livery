import { type NavListProps, navList, partSelector } from "@openlinkos/livery-spec/runtime";
import { type RefObject, useLayoutEffect, useRef, useState } from "react";

/** Where an entry begins and ends, counted from where the first one begins. */
interface Place {
  readonly start: number;
  readonly end: number;
}

/**
 * The entries for which there is no room in a row, by their number. The first ones stay, and the
 * current one wherever it is, because it says where the person is. The button for the others needs
 * room as well.
 */
export function withoutRoom(
  places: readonly Place[],
  { room, button, current }: { room: number; button: number; current: number },
): readonly number[] {
  // Two edges on the same pixel can differ by a trace.
  const within = (end: number, limit: number) => end <= limit + 0.5;
  const last = places.at(-1);
  if (!last || within(last.end, room)) return [];
  // Two groups stand further apart than two entries. Which of the distances is left between those
  // that stay does not matter that much, so it is the largest.
  const gap = Math.max(
    0,
    ...places.map(({ start }, index) => start - (places[index - 1]?.end ?? start)),
  );
  const own = places[current];
  const width = own ? own.end - own.start + gap : 0;
  const limit = room - button - gap;
  const first = places.findIndex(
    ({ end }, index) => !within(end + (index < current ? width : 0), limit),
  );
  return [...places.keys()].filter((index) => index >= first && index !== current);
}

/** Every entry has room. */
export const nothing: ReadonlySet<string> = new Set();

/**
 * The IDs of the entries that have no room in a row, and the ref of the row. All of them stay in the
 * document, hidden, so that the mark of the current one can go to each, and so that a server sends
 * every link.
 */
export function useRoom(
  isRow: boolean,
  items: NavListProps["items"],
  current: string | undefined,
): readonly [RefObject<HTMLElement | null>, ReadonlySet<string>] {
  const row = useRef<HTMLElement>(null);
  const [without, setWithout] = useState(nothing);
  // The list is a new one whenever the page is drawn. What it says seldom is.
  const said = isRow ? JSON.stringify(items) : "";

  useLayoutEffect(() => {
    const element = row.current;
    if (!element || !said) return setWithout(nothing);
    const ids = (JSON.parse(said) as NavListProps["items"]).map(({ id }) => id);
    const measure = () => {
      const found = withoutRoom(...measured(element, ids.indexOf(current ?? "")));
      setWithout((before) =>
        before.size === found.length && found.every((index) => before.has(ids[index] ?? ""))
          ? before
          : new Set(found.map((index) => ids[index] ?? "")),
      );
    };
    measure();
    // The window, the density and the font change how much room there is and how much is needed.
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const entry of element.querySelectorAll("li")) observer.observe(entry);
    return () => observer.disconnect();
  }, [said, current]);

  return [row, without];
}

/** What there is in a row, with all entries in it for a moment. Nothing is drawn in between. */
function measured(row: HTMLElement, current: number): Parameters<typeof withoutRoom> {
  const hidden = [...row.querySelectorAll<HTMLElement>("[hidden]")];
  for (const element of hidden) element.hidden = false;
  const { direction, paddingLeft, paddingRight } = getComputedStyle(row);
  const boxes = [...row.querySelectorAll("li")].map((entry) => entry.getBoundingClientRect());
  const more = row.querySelector(partSelector(navList, "more"))?.getBoundingClientRect();
  const room = row.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
  for (const element of hidden) element.hidden = true;

  const [first = new DOMRect()] = boxes;
  const places = boxes.map(({ left, right }) =>
    direction === "rtl"
      ? { start: first.right - right, end: first.right - left }
      : { start: left - first.left, end: right - first.left },
  );
  // Until the button is there: with an icon alone it is as wide as it is high, and so is an entry.
  return [places, { room, button: more?.width ?? first.height, current }];
}
