import { SegmentedControl } from "@openlinkos/livery-style-ledger/components/choice.tsx";
import { Select } from "@openlinkos/livery-style-ledger/components/select.tsx";
import { Stage } from "@openlinkos/livery-style-ledger/components/stage.tsx";
import { useEffect, useRef, useState } from "react";
import type { Shown } from "../model.ts";

export interface Still {
  light: string;
  dark: string;
  width: number;
  height: number;
}

export interface ShowcaseProps {
  styles: { id: string; name: string }[];
  shown: Shown[];
  size: "page" | "part";
  /** The first of them as pictures, until it runs. */
  stills?: { desktop: Still; phone?: Still };
  words: {
    style: string;
    screen: string;
    device: string;
    desktop: string;
    phone: string;
    mode: string;
    light: string;
    dark: string;
    alone: string;
    /** With {screen} and {style} in it. */
    title: string;
  };
}

type Device = "desktop" | "phone";
type Mode = "light" | "dark";
const windows = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const inBrowser = typeof window !== "undefined";
const matches = (query: string) => inBrowser && window.matchMedia(query).matches;

/** Waits until the page is there and the browser has nothing else to do. */
function whenIdle(work: () => void) {
  const idle = window.requestIdleCallback ?? ((then: () => void) => window.setTimeout(then, 200));
  if (document.readyState === "complete") idle(work);
  else window.addEventListener("load", () => idle(work), { once: true });
}

/**
 * The example application in the styles of the repository. The style, the screen, the width and the mode
 * are chosen above it. The same screen stays when the style changes, wherever a person has gone in it.
 */
export function Showcase({ styles, shown, size, stills, words }: ShowcaseProps) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [asked] = useState(() => new URLSearchParams(inBrowser ? window.location.search : ""));
  const first = shown[0]?.address ?? "/";
  const [style, setStyle] = useState(
    () => styles.find((one) => one.id === asked.get("style"))?.id ?? styles[0]?.id ?? "",
  );
  /** Where the application is now, also when a person went there inside it. */
  const [address, setAddress] = useState(
    () => shown.find((one) => one.id === asked.get("screen"))?.address ?? first,
  );
  const [src, setSrc] = useState(`/view/${style}${address}`);
  const [near, setNear] = useState(false);
  const [device, setDevice] = useState<Device>(() =>
    matches("(max-width: 760px)") ? "phone" : "desktop",
  );
  const [mode, setMode] = useState<Mode>(() =>
    matches("(prefers-color-scheme: dark)") ? "dark" : "light",
  );

  // The page is read first. The application is loaded when it comes near the window.
  useEffect(() => {
    const place = box.current;
    if (!place) return;
    const watch = new IntersectionObserver(
      (seen) => {
        if (!seen.some((one) => one.isIntersecting)) return;
        watch.disconnect();
        whenIdle(() => setNear(true));
      },
      { rootMargin: "240px" },
    );
    watch.observe(place);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const hear = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || typeof event.data?.at !== "string") return;
      if (event.source === frame.current?.contentWindow) setAddress(event.data.at);
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);

  const show = (nextStyle: string, nextAddress: string) => {
    setStyle(nextStyle);
    setAddress(nextAddress);
    setSrc(`/view/${nextStyle}${nextAddress}`);
    const query = new URLSearchParams(window.location.search);
    const screen = shown.find((one) => one.address === nextAddress);
    if (styles.length > 1) query.set("style", nextStyle);
    if (screen && shown.length > 1) query.set("screen", screen.id);
    window.history.replaceState(window.history.state, "", `?${query}${window.location.hash}`);
  };
  const put = (next: Mode, page = frame.current) => {
    const root = page?.contentDocument?.documentElement;
    if (root) root.dataset.mode = next;
  };

  const screen = shown.find((one) => one.address === address);
  const name = styles.find((one) => one.id === style)?.name ?? "";
  const seen = size === "page" ? windows[device] : device === "phone" ? { width: 390 } : undefined;
  return (
    <div ref={box}>
      <Stage
        src={near ? src : null}
        title={words.title.replace("{screen}", screen?.title ?? address).replace("{style}", name)}
        window={seen}
        size={size}
        still={stills && <StillPicture {...stills} />}
        onReady={(page) => {
          frame.current = page;
          put(mode, page);
        }}
        controls={
          <>
            {styles.length > 1 && styles.length < 5 && (
              <SegmentedControl
                label={words.style}
                value={style}
                onChange={(next) => show(next, address)}
                options={styles.map((one) => ({ value: one.id, label: one.name }))}
              />
            )}
            {styles.length > 4 && (
              <Select
                label={words.style}
                value={style}
                onChange={(next) => show(next, address)}
                options={styles.map((one) => ({ value: one.id, label: one.name }))}
              />
            )}
            {shown.length > 1 && (
              <Select
                label={words.screen}
                placeholder={words.screen}
                value={screen?.address ?? null}
                onChange={(next) => show(style, next)}
                options={shown.map((one) => ({ value: one.address, label: one.title }))}
              />
            )}
            <SegmentedControl
              label={words.device}
              value={device}
              onChange={(next) => setDevice(next as Device)}
              options={[
                { value: "desktop", label: words.desktop },
                { value: "phone", label: words.phone },
              ]}
            />
            <SegmentedControl
              label={words.mode}
              value={mode}
              onChange={(next) => {
                setMode(next as Mode);
                put(next as Mode);
              }}
              options={[
                { value: "light", label: words.light },
                { value: "dark", label: words.dark },
              ]}
            />
            <a href={`/view/${style}${address}`} target="_blank" rel="noreferrer">
              {words.alone}
            </a>
          </>
        }
      />
    </div>
  );
}

/** A screen as a picture, for the width of the window and the mode of the system. */
export function StillPicture({ desktop, phone }: { desktop: Still; phone?: Still }) {
  return (
    <picture>
      {phone && (
        <>
          <source
            media="(max-width: 760px) and (prefers-color-scheme: dark)"
            srcSet={phone.dark}
            width={phone.width}
            height={phone.height}
          />
          <source
            media="(max-width: 760px)"
            srcSet={phone.light}
            width={phone.width}
            height={phone.height}
          />
        </>
      )}
      <source media="(prefers-color-scheme: dark)" srcSet={desktop.dark} />
      <img
        src={desktop.light}
        width={desktop.width}
        height={desktop.height}
        alt=""
        loading="lazy"
      />
    </picture>
  );
}
