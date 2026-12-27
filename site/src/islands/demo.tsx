import { SegmentedControl } from "@openlinkos/livery-style-ledger/components/choice.tsx";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { DemoAct, Paint, Place, Shown } from "../model.ts";
import { Apps, calm, type Mode } from "./apps.ts";
import { CopyText } from "./copy.tsx";
import { Player, type State } from "./player.ts";
import { type Still, StillPicture } from "./still.tsx";

export interface DemoProps {
  acts: DemoAct[];
  /** The screens on which it is shown, one after the other. */
  screens: Shown[];
  /** The first of them in the first style, for whoever has no scripts or no movement. */
  stills?: { desktop: Still; phone?: Still };
  note: string;
  record: Place;
  words: {
    title: string;
    you: string;
    copy: string;
    copied: string;
    agent: string;
    empty: string;
    use: string;
    used: string;
    pause: string;
    play: string;
    back: string;
    on: string;
    mode: string;
    light: string;
    dark: string;
    alone: string;
    /** With {style} in it. */
    app: string;
  };
}

/** The window that the application sees. It is narrower than on the pages of the styles, so that it can be read. */
const windows = { desktop: { width: 1280, height: 832 }, phone: { width: 390 } };

/**
 * What happens when a person gives a style to an agent, with the real application: a sentence is typed, the agent
 * works, and the interface comes into being. The next sentence gives it another style. It plays by itself while it is in
 * sight, and stops for good when somebody uses the application.
 */
export function Demo({ acts, screens, stills, note, record, words }: DemoProps) {
  const last = acts[0]?.steps.length ?? 0;
  const place = useRef<HTMLDivElement>(null);
  const marks = useRef<HTMLDivElement>(null);
  const typed = useRef<HTMLSpanElement>(null);
  const waiting = useRef<HTMLSpanElement>(null);
  const lines = useRef<(HTMLElement | null)[]>([]);
  const apps = useRef<Apps | null>(null);
  const player = useRef<Player | null>(null);

  // As the page is written it shows the end of the first act.
  const [state, setState] = useState<State>({ act: 0, step: last });
  const [playing, setPlaying] = useState(false);
  const [taken, setTaken] = useState(false);
  const [empty, setEmpty] = useState(false);
  /** Unknown at first, and false when the application did not come. */
  const [live, setLive] = useState<boolean>();
  const [address, setAddress] = useState(screens[0]?.address ?? "/");
  const [mode, setMode] = useState<Mode>("light");
  const act = acts[state.act];

  useEffect(() => {
    if (!place.current || !marks.current) return;
    const mine = new Apps(place.current, {
      title: (style) =>
        words.app.replace("{style}", acts.find((one) => one.style === style)?.name ?? ""),
      onAddress: setAddress,
      onUse: () => player.current?.take(),
    });
    apps.current = mine;
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const dark = () => {
      setMode(system.matches ? "dark" : "light");
      mine.setMode(system.matches ? "dark" : "light");
    };
    dark();
    system.addEventListener("change", dark);
    const narrow = window.matchMedia("(max-width: 760px)");
    const size = () => mine.setWindow(narrow.matches ? windows.phone : windows.desktop);
    size();
    narrow.addEventListener("change", size);

    const play = new Player({
      acts,
      screens,
      apps: mine,
      marks: marks.current,
      lines: lines.current.filter((one) => one !== null),
      onState: setState,
      onPlaying: setPlaying,
      onTaken: setTaken,
      onEmpty: setEmpty,
      onLive: setLive,
      onTyped: (says, count) => {
        if (typed.current) typed.current.textContent = says.slice(0, count);
        if (waiting.current) waiting.current.textContent = says.slice(count);
      },
    });
    player.current = play;
    const watch = new IntersectionObserver(
      ([entry]) => play.see((entry?.intersectionRatio ?? 0) > 0.3),
      { threshold: [0, 0.3, 0.31] },
    );
    watch.observe(place.current);
    const hide = () => play.away(document.hidden);
    document.addEventListener("visibilitychange", hide);
    play.begin();
    return () => {
      watch.disconnect();
      document.removeEventListener("visibilitychange", hide);
      system.removeEventListener("change", dark);
      narrow.removeEventListener("change", size);
      play.end();
      mine.end();
    };
  }, [acts, screens, words]);

  if (!act) return null;
  const count = Math.max(0, Math.min(last, state.step));
  return (
    <div
      className="site-demo"
      data-act={state.act}
      data-playing={playing || undefined}
      data-taken={taken || undefined}
      data-empty={empty || undefined}
      data-live={live}
    >
      <figure className="site-talk" aria-label={words.title}>
        <figcaption>
          {words.you}
          <CopyText
            key={act.style}
            kind="quiet"
            text={act.text}
            label={words.copy}
            copied={words.copied}
          />
        </figcaption>
        <p className="site-talk-says">
          {/* The clock writes the letters. React only writes what stands there before it begins. */}
          <span ref={typed} data-on={(playing && state.step < 0) || undefined}>
            {acts[0]?.says}
          </span>
          <span ref={waiting} className="site-talk-waits" />
        </p>
        <p className="site-talk-agent">
          {words.agent}
          <b>{`${Math.min(last, count + (count < last && state.step >= 0 ? 1 : 0))}/${last}`}</b>
        </p>
        <ol>
          {act.steps.map((step, index) => (
            <li
              key={step}
              data-state={index < state.step ? "done" : index === state.step ? "now" : "waits"}
              data-last={index === Math.min(count, last - 1) || undefined}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="8" cy="8" r="6.25" pathLength="100" />
                <path d="M5 8.3 7.2 10.4 11 6" pathLength="100" />
              </svg>
              {step}
            </li>
          ))}
        </ol>
      </figure>

      <div className="site-window">
        {acts.map((one, index) => (
          <Glow key={one.style} paints={one.paints} on={index === state.act && !empty} />
        ))}
        <div ref={place} className="site-stage" data-size="demo">
          {stills && <Instead {...stills} live={live} />}
          <p className="site-window-empty">{words.empty}</p>
        </div>
        <div ref={marks} className="site-window-marks" aria-hidden="true" />
        <Copied
          key={act.style}
          act={act}
          on={state.step === (state.act === 0 ? 0 : 1)}
          middle={state.act === 0}
        />
      </div>

      <div className="site-player">
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would need a visible legend. */}
        <div className="site-player-keys" role="group" aria-label={words.title}>
          <button type="button" aria-label={words.back} onClick={() => player.current?.step(-1)}>
            <ChevronLeft aria-hidden />
          </button>
          <button
            type="button"
            aria-label={playing ? words.pause : words.play}
            onClick={() => player.current?.toggle()}
          >
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          </button>
          <button type="button" aria-label={words.on} onClick={() => player.current?.step(1)}>
            <ChevronRight aria-hidden />
          </button>
        </div>
        <ol className="site-player-acts">
          {acts.map((one, index) => (
            <li key={one.style}>
              <button
                type="button"
                aria-current={index === state.act ? "step" : undefined}
                onClick={() => player.current?.jump(index)}
              >
                {taken ? one.name : one.label}
                <span>
                  <i
                    ref={(line) => {
                      lines.current[index] = line;
                    }}
                  />
                </span>
              </button>
            </li>
          ))}
        </ol>
        <SegmentedControl
          label={words.mode}
          value={mode}
          onChange={(next) => {
            setMode(next as Mode);
            apps.current?.setMode(next as Mode);
          }}
          options={[
            { value: "light", label: words.light },
            { value: "dark", label: words.dark },
          ]}
        />
      </div>
      <p className="site-player-note">
        <span>{taken ? words.used : words.use}</span>{" "}
        <a href={`/view/${act.style}${address}`} target="_blank" rel="noreferrer">
          {words.alone}
        </a>
        <br />
        {note} <a href={record.to}>{record.label}</a>
      </p>
    </div>
  );
}

/**
 * The picture of the first screen, for whoever has no scripts, asked for less movement or has a slow line. Everybody
 * else sees the application come into being, and does not load it.
 */
function Instead({
  live,
  ...stills
}: {
  desktop: Still;
  phone?: Still;
  live: boolean | undefined;
}) {
  const picture = (
    <div className="site-stage-still">
      <StillPicture {...stills} />
    </div>
  );
  if (typeof window === "undefined") return <noscript>{picture}</noscript>;
  return live === false || (live === undefined && calm()) ? picture : null;
}

/** The light of a style around its window. A policy refuses styles in the markup, so the colours are set here. */
function Glow({ paints, on }: { paints: Paint[]; on: boolean }) {
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const [index, { light, dark }] of paints.entries())
      place.current?.style.setProperty(`--paint-${index + 1}`, `light-dark(${light}, ${dark})`);
  }, [paints]);
  return <div ref={place} className="site-glow" data-on={on || undefined} aria-hidden="true" />;
}

/** What the agent has copied into the project: the paints of the style and what else is in its folder. */
function Copied({ act, on, middle }: { act: DemoAct; on: boolean; middle: boolean }) {
  return (
    <div
      className="site-copied"
      data-on={on || undefined}
      data-middle={middle || undefined}
      aria-hidden="true"
    >
      <Paints of={act.paints} />
      <strong>{act.name}</strong>
      <span>{act.holds}</span>
    </div>
  );
}

export function Paints({ of }: { of: Paint[] }) {
  const place = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    for (const [index, { light, dark }] of of.entries())
      (place.current?.children[index] as HTMLElement | undefined)?.style.setProperty(
        "background",
        `light-dark(${light}, ${dark})`,
      );
  }, [of]);
  return (
    <span ref={place} className="site-paints">
      {of.map((one) => (
        <i key={one.name} />
      ))}
    </span>
  );
}
