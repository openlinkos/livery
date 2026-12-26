import type { TerminalSize } from "@openlinkos/livery-spec/runtime";
import type { Terminal as XTerm } from "@xterm/xterm";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type Film, paceOf } from "./recording.ts";

export const speeds = [0.5, 1, 2, 4, 8] as const;
/** How far an arrow key goes, in seconds of playing. */
const step = 5;
/** How often the page is told where one is while it is played, in milliseconds. */
const often = 200;

export interface Player {
  /** Where one is, in seconds of the recording. */
  readonly at: number;
  /** Where one is and how long it is, in seconds of playing. What took too long is shortened. */
  readonly played: number;
  readonly length: number;
  /** A place in the recording, as a part of the time that it is played. */
  readonly share: (seconds: number) => number;
  readonly playing: boolean;
  readonly speed: number;
  readonly setSpeed: (speed: number) => void;
  readonly play: () => void;
  readonly pause: () => void;
  readonly toggle: () => void;
  /** Goes to a place in the recording. */
  readonly seek: (seconds: number) => void;
  /** Goes to a place in the time that it is played. */
  readonly seekPlayed: (seconds: number) => void;
  /** Goes one step on or back. */
  readonly skip: (by: 1 | -1) => void;
}

interface Settings {
  readonly position: number | undefined;
  readonly defaultPosition: number | undefined;
  readonly onPositionChange: ((seconds: number) => void) | undefined;
  readonly idleLimit: number | undefined;
}

/** Empties the terminal in its turn. `terminal.reset()` would come before what is still waiting. */
const emptied = "\x1bc";

/** Replays a recording into a terminal. */
export function usePlayer(
  terminal: XTerm | undefined,
  film: Film,
  { position, defaultPosition, onPositionChange, idleLimit = film.idleLimit }: Settings,
): Player {
  const { events, columns, rows, length: end } = film;
  const pace = useMemo(() => paceOf(film, idleLimit), [film, idleLimit]);
  const within = useCallback((seconds: number) => Math.min(end, Math.max(0, seconds)), [end]);
  const [at, setAt] = useState(() => within(position ?? defaultPosition ?? 0));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);

  /** Where one is to be. The state follows it a few times in a second. */
  const place = useRef(at);
  /** Where one was told last to be. Another position of the project is a wish. */
  const told = useRef(position);
  const latest = useRef({ position, onPositionChange, start: position ?? defaultPosition ?? 0 });
  useLayoutEffect(() => {
    latest.current = { position, onPositionChange, start: position ?? defaultPosition ?? 0 };
  });

  /** Writes what is missing between what the terminal shows and the place where one is to be. */
  const write = useMemo(() => {
    let shown = { seconds: 0, written: 0, isNew: true };
    let isWriting = false;
    const next = () => {
      if (!terminal) return;
      const seconds = place.current;
      const isBack = shown.isNew || seconds < shown.seconds;
      let written = isBack ? 0 : shown.written;
      let data = isBack ? emptied : "";
      const resize = ({ columns, rows }: TerminalSize) => {
        // In its turn as well: what was written before was written for another size.
        terminal.write(data, () => terminal.resize(columns, rows));
        data = "";
      };
      if (isBack) resize({ columns, rows });
      for (let event = events[written]; event && event[0] <= seconds; event = events[written]) {
        if (typeof event[1] === "string") data += event[1];
        else resize(event[1]);
        written++;
      }
      shown = { seconds, written, isNew: false };
      if (data === "" && !isBack) return;
      isWriting = true;
      terminal.write(data, () => {
        isWriting = false;
        // Somebody has gone elsewhere meanwhile. Only the last place counts.
        if (place.current !== seconds) next();
      });
    };
    return () => {
      if (!isWriting) next();
    };
  }, [terminal, events, columns, rows]);

  const go = useCallback(
    (seconds: number, tells: boolean) => {
      place.current = within(seconds);
      setAt(place.current);
      if (tells) {
        told.current = place.current;
        latest.current.onPositionChange?.(place.current);
      }
      write();
    },
    [write, within],
  );

  // The start of another recording, or of this one in another terminal.
  const [shownFilm, setShownFilm] = useState(events);
  if (shownFilm !== events) {
    setShownFilm(events);
    setPlaying(false);
  }
  useEffect(() => {
    if (!terminal) return;
    told.current = latest.current.position;
    go(latest.current.start, false);
  }, [terminal, go]);

  useEffect(() => {
    if (position === undefined || position === told.current) return;
    told.current = position;
    go(position, false);
  }, [position, go]);

  useEffect(() => {
    if (!playing || !terminal) return;
    let last = performance.now();
    let shown = last;
    const step = (now: number) => {
      const isTime = now - shown > often;
      const { position } = latest.current;
      // The project keeps the position, and has not taken the last one.
      if (isTime && position !== undefined && position !== told.current) {
        told.current = position;
        place.current = within(position);
      }
      // A page that nobody looks at gets no frames. The recording waits there.
      const passed = Math.min(now - last, 1000);
      const played = pace.played(place.current) + (passed / 1000) * speed;
      const isOver = played >= pace.length;
      last = now;
      place.current = isOver ? end : pace.recorded(played);
      write();
      if (isTime || isOver) {
        shown = now;
        setAt(place.current);
        told.current = place.current;
        latest.current.onPositionChange?.(place.current);
      }
      if (isOver) setPlaying(false);
      else frame = requestAnimationFrame(step);
    };
    let frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, terminal, speed, pace, end, write, within]);

  const share = useCallback(
    (seconds: number) => (pace.length > 0 ? pace.played(within(seconds)) / pace.length : 0),
    [pace, within],
  );
  return useMemo(() => {
    const seek = (seconds: number) => go(seconds, true);
    const seekPlayed = (seconds: number) =>
      seek(pace.recorded(Math.min(pace.length, Math.max(0, seconds))));
    const play = () => {
      if (place.current >= end) seek(0);
      setPlaying(true);
    };
    const pause = () => {
      setPlaying(false);
      setAt(place.current);
    };
    return {
      at,
      played: pace.played(at),
      length: pace.length,
      share,
      playing,
      speed,
      setSpeed,
      play,
      pause,
      toggle: playing ? pause : play,
      seek,
      seekPlayed,
      skip: (by) => seekPlayed(pace.played(place.current) + by * step),
    };
  }, [at, playing, speed, pace, end, go, share]);
}
