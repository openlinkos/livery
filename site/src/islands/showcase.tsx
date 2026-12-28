import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Button } from "@openlinkos/livery-style-ledger/components/button.tsx";
import { SegmentedControl } from "@openlinkos/livery-style-ledger/components/choice.tsx";
import { Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Shown } from "../model.ts";
import { Apps, calm, type Mode } from "./apps.ts";
import { type Still, StillPicture } from "./still.tsx";

export interface ShowcaseProps {
  style: { id: string; name: string };
  shown: Shown[];
  size: "page" | "part";
  /** The first of them as pictures, until it runs. */
  stills?: { desktop: Still; phone?: Still };
  /** The screens as small pictures in one file, each below the one before, and in which order. */
  sheet?: Still & { screens: string[] };
  words: {
    screen: string;
    device: string;
    desktop: string;
    phone: string;
    mode: string;
    light: string;
    dark: string;
    alone: string;
    back: string;
    use: string;
    /** With {name} in it: what was pressed in a component, where nothing else would answer. */
    pressed: string;
    /** With {screen} and {style} in it. */
    title: string;
  };
}

type Device = "desktop" | "phone";
const windows = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const inBrowser = typeof window !== "undefined";
const matches = (query: string) => inBrowser && window.matchMedia(query).matches;

/**
 * The example application in one style, or one of its components. The screen, the width and the mode are chosen around
 * it. It is one application that goes from screen to screen, so what is chosen is there at once.
 */
export function Showcase({ style, shown, size, stills, sheet, words }: ShowcaseProps) {
  const place = useRef<HTMLDivElement>(null);
  const pictures = useRef<HTMLDivElement>(null);
  const apps = useRef<Apps | null>(null);
  const [asked] = useState(() => new URLSearchParams(inBrowser ? window.location.search : ""));
  /** Where the application is now, also when a person went there inside it. */
  const [address, setAddress] = useState(
    () => (shown.find((one) => one.id === asked.get("screen")) ?? shown[0])?.address ?? "/",
  );
  /** The application has come. */
  const [there, setThere] = useState(false);
  const [pressed, setPressed] = useState({ name: "", count: 0 });
  const [device, setDevice] = useState<Device>(() =>
    matches("(max-width: 760px)") ? "phone" : "desktop",
  );
  const [mode, setMode] = useState<Mode>(() =>
    matches("(prefers-color-scheme: dark)") ? "dark" : "light",
  );
  const small = useInMode(sheet, mode);
  const screen = shown.find((one) => one.address === address);
  const title = words.title
    .replace("{screen}", screen?.title ?? address)
    .replace("{style}", style.name);

  // What it begins with is read once. A later choice is told to it below.
  useEffect(() => {
    if (!place.current) return;
    const mine = new Apps(place.current, {
      title: () => title,
      onAddress: setAddress,
      onPress: (name) => size === "part" && setPressed(({ count }) => ({ name, count: count + 1 })),
    });
    apps.current = mine;
    mine.setMode(mode);
    mine.go(address);
    // The application is loaded when it comes near the window, and rests out of sight.
    let asked = false;
    const watch = new IntersectionObserver(
      ([entry]) => {
        const near = entry?.isIntersecting ?? false;
        mine.rest(!near);
        if (!near) mine.hold(true);
        if (!near || asked) return;
        asked = true;
        void mine.show(style.id).then(() => setThere(true));
      },
      { rootMargin: "240px" },
    );
    watch.observe(place.current);
    return () => {
      watch.disconnect();
      mine.end();
    };
  }, [style.id]);

  useEffect(() => {
    const seen =
      size === "page" ? windows[device] : device === "phone" ? { width: 390 } : undefined;
    apps.current?.setWindow(seen);
  }, [device, size]);
  useEffect(() => apps.current?.setMode(mode), [mode]);
  useEffect(() => {
    const frame = apps.current?.frameOf(style.id);
    if (frame) frame.title = title;
    const query = new URLSearchParams(window.location.search);
    const id = shown.find((one) => one.address === address)?.id;
    if (!id || shown.length < 2 || query.get("screen") === id) return;
    if (id === shown[0]?.id && !query.has("screen")) return;
    query.set("screen", id);
    window.history.replaceState(window.history.state, "", `?${query}${window.location.hash}`);
  }, [address, shown, style.id, title]);

  // The screen is also chosen inside the application. Its picture comes into sight, and nothing else moves.
  useEffect(() => {
    const row = pictures.current;
    const one = row?.querySelector<HTMLElement>(`[data-screen="${screen?.id}"]`);
    if (!row || !one) return;
    const [from, to] = [one.offsetLeft, row.scrollLeft];
    if (from >= to && from + one.offsetWidth <= to + row.clientWidth) return;
    row.scrollTo({ left: from - one.offsetWidth, behavior: calm() ? "auto" : "smooth" });
  }, [screen?.id]);

  const show = (next: string) => {
    setAddress(next);
    apps.current?.go(next);
  };

  return (
    <div className="site-showcase">
      {shown.length > 1 && (
        <RadioGroup
          ref={pictures}
          className="site-screens"
          aria-label={words.screen}
          value={address}
          onValueChange={(next) => show(String(next))}
        >
          {shown.map((one) => (
            <Radio.Root
              key={one.id}
              value={one.address}
              className="site-screen"
              data-screen={one.id}
            >
              <i>{sheet && small && <SmallPicture sheet={sheet} src={small} screen={one.id} />}</i>
              <span>{one.title}</span>
            </Radio.Root>
          ))}
        </RadioGroup>
      )}
      <div className="site-showcase-controls">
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
          onChange={(next) => setMode(next as Mode)}
          options={[
            { value: "light", label: words.light },
            { value: "dark", label: words.dark },
          ]}
        />
        {/* Where there is no other screen to choose, a link inside it would lead away for good. */}
        {shown.length === 1 && address !== shown[0]?.address && (
          <Button small icon={Undo2} onClick={() => show(shown[0]?.address ?? "/")}>
            {words.back}
          </Button>
        )}
      </div>
      <div ref={place} className="site-stage" data-size={size} data-window={device}>
        <div className="site-stage-still">
          {/* Until the application is there, a press is answered with the small picture of what was chosen. Behind the
              application nothing changes any more: nobody would see it, and the press would wait for it. */}
          {!there && sheet && small && screen && screen !== shown[0] && device === "desktop" ? (
            <SmallPicture sheet={sheet} src={small} screen={screen.id} />
          ) : (
            stills && <StillPicture {...stills} first />
          )}
        </div>
      </div>
      <p className="site-showcase-hint">
        {words.use}{" "}
        <a href={`/view/${style.id}${address}`} target="_blank" rel="noreferrer">
          {words.alone}
        </a>
        {size === "part" && (
          <output>
            {pressed.count > 0 && (
              <span key={pressed.count}>{words.pressed.replace("{name}", pressed.name)}</span>
            )}
          </output>
        )}
      </p>
    </div>
  );
}

/** One screen of the sheet. It is an SVG, because the policy of the site refuses a style in the markup. */
function SmallPicture({
  sheet,
  src,
  screen,
}: {
  sheet: NonNullable<ShowcaseProps["sheet"]>;
  src: string;
  screen: string;
}) {
  const { width, height, screens } = sheet;
  const one = height / screens.length;
  return (
    <svg viewBox={`0 ${one * screens.indexOf(screen)} ${width} ${one}`} aria-hidden="true">
      <image href={src} width={width} height={height} />
    </svg>
  );
}

/**
 * The small pictures are in the mode in which the application is shown. The other sheet takes the place of this one when
 * it can be drawn, and is only asked for when the application has answered the press.
 */
function useInMode(sheet: Still | undefined, mode: Mode) {
  const wanted = sheet?.[mode];
  const [src, setSrc] = useState(wanted);
  useEffect(() => {
    if (!wanted || src === wanted) return;
    let left = false;
    const later = window.setTimeout(() => {
      const next = new Image();
      next.src = wanted;
      const take = () => !left && setSrc(wanted);
      next.decode().then(take, take);
    }, 120);
    return () => {
      left = true;
      window.clearTimeout(later);
    };
  }, [src, wanted]);
  return src;
}
