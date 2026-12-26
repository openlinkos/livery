"use client";

import {
  terminal as definition,
  partAttributes,
  partVariables,
  rootAttributes,
  type TerminalElement,
  type TerminalProps,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import {
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { report, useArrange, useMessages } from "../../foundation/index.ts";
import { Failure } from "../../lists/failure.tsx";
import { Controls } from "./Controls.tsx";
import { handleKeys } from "./keys.ts";
import { fillPlace, shrinkText } from "./place.ts";
import { clock, type Film, filmOf, isSameRecording } from "./recording.ts";
import { useCopyOnSelect, usePerson } from "./settings.ts";
import { type Finding, Tools, useFinding } from "./Tools.tsx";
import { usePlayer } from "./use-player.ts";
import { useXterm } from "./use-xterm.ts";

export function Terminal(props: TerminalProps) {
  return props.recording === undefined ? <Live {...props} /> : <Recording {...props} />;
}

type ReplayProps = Extract<TerminalProps, { readonly recording: unknown }>;
type LiveProps = Exclude<TerminalProps, ReplayProps>;

function Live(props: LiveProps) {
  const { label, fixedSize, readOnly, busy, error, onRetry, ref } = withDefaults(definition, props);
  const message = useMessages(definition);
  const screen = useRef<HTMLDivElement>(null);
  const hint = useId();
  const person = usePerson();
  // What somebody types while nobody listens would be lost.
  const locked = readOnly || busy || Boolean(error);
  const { columns, rows } = fixedSize ?? {};
  const isGiven = columns !== undefined && rows !== undefined;
  const loaded = useXterm(screen, {
    label,
    describedBy: readOnly ? undefined : hint,
    size: isGiven ? { columns, rows } : undefined,
    locked,
    quiet: false,
    tooMuch: message("tooMuch"),
    person,
    place: isGiven ? shrinkText : fillPlace,
  });
  const terminal = typeof loaded === "object" ? loaded : undefined;
  const finding = useFinding(terminal, locked);
  useCopyOnSelect(terminal, screen, { copies: person.copyOnSelect === true, locked });

  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    if (terminal) handleKeys(terminal, { locked });
  }, [terminal, locked]);

  useEffect(() => {
    // In its turn, because what was written before was written for the size before.
    if (terminal && isGiven) terminal.write("", () => terminal.resize(columns, rows));
  }, [terminal, isGiven, columns, rows]);

  useEffect(() => {
    if (!terminal) return;
    const size = () => ({ columns: terminal.cols, rows: terminal.rows });
    const tell = () => latest.current.onResize?.(size());
    const typed = terminal.onData((data) => latest.current.onInput?.(data));
    const resized = terminal.onResize(tell);
    // A program has to know the size before it writes the first line.
    tell();
    const write: Write = (data) =>
      new Promise<void>((resolve) => {
        if (typeof data === "string" || data instanceof Uint8Array) terminal.write(data, resolve);
        else {
          terminal.write("", () => {
            if (latest.current.fixedSize) terminal.resize(data.columns, data.rows);
            else {
              report(
                "`write` takes a size only in a `Terminal` with `fixedSize`. This one has as many columns and rows as there is room for, and tells them with `onResize`.",
              );
            }
            resolve();
          });
        }
      });
    const stop = latest.current.output(write, size);
    return () => {
      // An `async` function may still be on its way to what it has to stop.
      if (typeof stop === "function") stop();
      else stop?.then((late) => typeof late === "function" && late());
      typed.dispose();
      resized.dispose();
    };
  }, [terminal]);

  const canPaste = terminal !== undefined && !locked;
  const problem = error || (loaded === "failed" && message("notLoaded"));
  return (
    <Frame
      ref={ref}
      can={{ paste: (text) => canPaste && terminal.paste(text) }}
      terminal={loaded}
      states={{ busy, readonly: readOnly }}
      fit={isGiven ? "letters" : "lines"}
      screen={screen}
      finding={finding}
      problem={problem && <Problem words={problem} busy={busy} onRetry={onRetry} />}
      notice={
        <div role="status">
          {busy && <div {...partAttributes(definition, "notice")}>{message("connecting")}</div>}
        </div>
      }
      tools={
        <Tools
          finding={finding}
          hint={
            !readOnly && (
              <span {...partAttributes(definition, "hint")} id={hint}>
                {message("leave")}
              </span>
            )
          }
        />
      }
    />
  );
}

type Write = Parameters<LiveProps["output"]>[0];

const nothing: Film = {
  columns: 80,
  rows: 24,
  events: [],
  length: 0,
  idleLimit: undefined,
  marks: [],
};

/** The recording as it is played, once for each recording. */
function useFilm(recording: ReplayProps["recording"]): Film | undefined {
  // The same recording can be written anew at each render of the project. It goes on then.
  const [kept, setKept] = useState(recording);
  const isNew = !isSameRecording(kept, recording);
  if (isNew) setKept(recording);
  const current = isNew ? recording : kept;
  return useMemo(() => filmOf(current), [current]);
}

function Recording(props: ReplayProps) {
  const { label, recording, position, defaultPosition, onPositionChange, idleLimit, ref } = props;
  const message = useMessages(definition);
  const screen = useRef<HTMLDivElement>(null);
  const person = usePerson();
  const readable = useFilm(recording);
  const film = readable ?? nothing;
  const { columns, rows, events, marks, length } = film;
  const place = useMemo(() => {
    const later = events.flatMap(([, data]) => (typeof data === "string" ? [] : [data]));
    return (...[terminal, screen]: Parameters<typeof fillPlace>) =>
      shrinkText(terminal, screen, [{ columns, rows }, ...later]);
  }, [events, columns, rows]);
  const loaded = useXterm(screen, {
    label,
    describedBy: undefined,
    size: { columns, rows },
    locked: true,
    // Reading out what a program once wrote, as fast as it wrote it, helps nobody.
    quiet: true,
    tooMuch: message("tooMuch"),
    person,
    place,
  });
  const terminal = typeof loaded === "object" ? loaded : undefined;
  const finding = useFinding(terminal, true);
  useCopyOnSelect(terminal, screen, { copies: person.copyOnSelect === true, locked: true });
  const player = usePlayer(terminal, film, {
    position,
    defaultPosition,
    onPositionChange,
    idleLimit,
  });

  const latest = useRef(player);
  useEffect(() => {
    latest.current = player;
  });
  useEffect(() => {
    if (!terminal) return;
    handleKeys(terminal, {
      locked: true,
      play: (key) => {
        const { toggle, skip } = latest.current;
        if (key === " ") toggle();
        else if (key === "ArrowRight") skip(1);
        else if (key === "ArrowLeft") skip(-1);
        else return false;
        return true;
      },
    });
  }, [terminal]);

  const moments = useMemo(
    () =>
      props.moments ??
      // Whoever only presses the key for a mark gives it no words.
      marks.map(({ position, label }, index) => ({
        id: String(index),
        position,
        label: label || clock(position, length),
      })),
    [props.moments, marks, length],
  );
  const problem = !readable ? message("unreadable") : loaded === "failed" && message("notLoaded");
  return (
    <Frame
      ref={ref}
      can={{ play: player.play, pause: player.pause }}
      terminal={loaded}
      states={{ busy: false, readonly: false }}
      fit="letters"
      screen={screen}
      finding={finding}
      problem={problem && <Problem words={problem} />}
      tools={finding.isOpen && <Tools finding={finding} />}
      player={<Controls player={player} moments={moments} end={length} finding={finding} />}
    />
  );
}

function Problem({
  words,
  busy = false,
  onRetry,
}: {
  readonly words: string;
  readonly busy?: boolean | undefined;
  readonly onRetry?: (() => void) | undefined;
}) {
  return (
    <div {...partAttributes(definition, "problem")}>
      <Failure whole={false} busy={busy} onRetry={onRetry}>
        {words}
      </Failure>
    </div>
  );
}

/** What the element of the `ref` can do besides what every element can. */
type Can = Partial<Pick<TerminalElement, "paste" | "play" | "pause">>;

interface FrameProps {
  readonly ref: Ref<TerminalElement> | undefined;
  readonly can: Can;
  readonly terminal: ReturnType<typeof useXterm>;
  readonly states: { readonly busy: boolean; readonly readonly: boolean };
  readonly fit: "lines" | "letters";
  readonly screen: Ref<HTMLDivElement>;
  readonly finding: Finding;
  readonly problem: ReactNode;
  readonly notice?: ReactNode;
  readonly tools: ReactNode;
  readonly player?: ReactNode;
}

function Frame({
  ref,
  can,
  terminal,
  states,
  fit,
  screen,
  finding,
  problem,
  notice,
  tools,
  player,
}: FrameProps) {
  const arrange = useArrange(definition);
  const { textSize, palette, font } = usePerson();
  const root = useElement(ref, can, terminal);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it hears a shortcut from anything in it
    <div
      {...rootAttributes(definition, { ...states, palette, font })}
      style={partVariables(definition, {
        // In parts of the size that the browser has for text, so that a larger one counts here too.
        textSize: textSize === undefined ? undefined : `${textSize / 16}rem`,
      })}
      ref={root}
      onKeyDown={finding.onKeyDown}
    >
      {arrange("root", {
        problem,
        notice,
        screen: <div {...partAttributes(definition, "screen", { fit })} ref={screen} dir="ltr" />,
        tools,
        player,
      })}
    </div>
  );
}

/** Gives the project the root with what a terminal can do besides, as a `<video>` can play. */
function useElement(
  ref: Ref<TerminalElement> | undefined,
  can: Can,
  terminal: ReturnType<typeof useXterm>,
) {
  const root = useRef<TerminalElement>(null);
  const latest = useRef({ can, terminal });
  useLayoutEffect(() => {
    latest.current = { can, terminal };
  });
  /** Somebody has asked for the focus while there was nothing yet to take it. */
  const isWanted = useRef(false);
  const focus = useCallback(() => {
    const { terminal } = latest.current;
    if (typeof terminal === "object") terminal.focus();
    else isWanted.current = true;
  }, []);
  useEffect(() => {
    if (typeof terminal !== "object" || !isWanted.current) return;
    isWanted.current = false;
    // Meanwhile a person may have gone on to something else.
    const { activeElement, body } = document;
    if (activeElement === null || activeElement === body) terminal.focus();
  }, [terminal]);
  useImperativeHandle(
    ref,
    () =>
      Object.assign(root.current as TerminalElement, {
        focus,
        paste: (text: string) => latest.current.can.paste?.(text),
        play: () => latest.current.can.play?.(),
        pause: () => latest.current.can.pause?.(),
      }),
    [focus],
  );
  return root;
}
