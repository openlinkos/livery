import { screens } from "@openlinkos/livery-example";
import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./stage.css";
import { styles } from "./styles";

const sizes = {
  desktop: { label: "Desktop", width: 1440, height: 900 },
  phone: { label: "Phone", width: 390, height: 844 },
};
type Size = keyof typeof sizes;
type Mode = "system" | "light" | "dark";
const modes: Mode[] = ["system", "light", "dark"];

/** What is shown is in the address, so that a link shows the same. */
const first = new URLSearchParams(window.location.search);
const pick = <Value extends string>(name: string, values: readonly Value[]): Value =>
  values.find((value) => value === first.get(name)) ?? (values[0] as Value);

/**
 * The example application in a frame whose size depends on nothing but the window and the chosen device.
 * Another screen or another style changes what is in it and moves nothing around it.
 */
function Stage() {
  const [style, setStyle] = useState(() =>
    pick(
      "style",
      styles.map((one) => one.id),
    ),
  );
  const [screen, setScreen] = useState(() =>
    pick(
      "screen",
      screens.map((one) => one.id),
    ),
  );
  const [size, setSize] = useState<Size>(() => pick("size", Object.keys(sizes) as Size[]));
  const [mode, setMode] = useState<Mode>(() => pick("mode", modes));
  const place = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLIFrameElement>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const address = screens.find((one) => one.id === screen)?.address ?? "/";
  const [source] = useState(address);

  useEffect(() => {
    window.history.replaceState(null, "", `?${new URLSearchParams({ style, screen, size, mode })}`);
  }, [style, screen, size, mode]);
  useEffect(() => {
    if (!place.current) return;
    const watch = new ResizeObserver(
      ([entry]) =>
        entry && setRoom({ width: entry.contentRect.width, height: entry.contentRect.height }),
    );
    watch.observe(place.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const hear = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || typeof event.data?.at !== "string") return;
      const found = screens.find((one) => one.address === event.data.at);
      if (found) setScreen(found.id);
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);

  const paint = () => {
    const page = view.current?.contentDocument?.documentElement;
    if (!page) return;
    if (mode === "system") delete page.dataset.mode;
    else page.dataset.mode = mode;
  };
  // A new choice is carried into the frame.
  useEffect(paint, [mode]);

  const { width, height } = sizes[size];
  const scale = Math.min(1, room.width / width, room.height / height);
  return (
    <div className="stage-page">
      <header>
        <strong>Livery preview</strong>
        <label>
          Style
          <select value={style} onChange={(event) => setStyle(event.target.value)}>
            {styles.map((one) => (
              <option key={one.id} value={one.id}>
                {one.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Screen
          <select
            value={screen}
            onChange={(event) => {
              setScreen(event.target.value);
              const to = screens.find((one) => one.id === event.target.value)?.address;
              view.current?.contentWindow?.postMessage({ go: to }, window.location.origin);
            }}
          >
            {screens.map((one) => (
              <option key={one.id} value={one.id}>
                {one.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Device
          <select value={size} onChange={(event) => setSize(event.target.value as Size)}>
            {Object.entries(sizes).map(([key, one]) => (
              <option key={key} value={key}>
                {one.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mode
          <select value={mode} onChange={(event) => setMode(event.target.value as Mode)}>
            {modes.map((one) => (
              <option key={one} value={one}>
                {one[0]?.toUpperCase() + one.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <a href={`/view/${style}${address}`} target="_blank" rel="noreferrer">
          Open alone
        </a>
      </header>
      <div ref={place} className="stage-place">
        <div className="stage" style={{ width: width * scale, height: height * scale }}>
          <iframe
            key={style}
            ref={view}
            title="Example application"
            src={`/view/${style}${source}`}
            width={width}
            height={height}
            style={{ transform: `scale(${scale})` }}
            onLoad={paint}
          />
        </div>
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <Stage />
    </StrictMode>,
  );
