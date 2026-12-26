import { type ReactNode, useEffect, useRef, useState } from "react";

export interface StageProps {
  /** The page that runs in it. Another address takes its place when it is there. Without one the picture stays. */
  src: string | null;
  /** What runs in it, for a screen reader. */
  title: string;
  /** The window that the page sees, in pixels. The stage shows it smaller when there is less room. */
  window: { width: number; height: number };
  /** The page as a picture, until it runs. It fills the stage. */
  still?: ReactNode;
  /** The page stands still and can be seen now. */
  onReady?: (frame: HTMLIFrameElement) => void;
}

interface Running {
  key: number;
  src: string;
  ready: boolean;
}

/** Waits until a page of this site has drawn itself and nothing on it moves any more. */
async function drawn(frame: HTMLIFrameElement, still: () => boolean) {
  const next = () => new Promise((done) => window.setTimeout(done, 40));
  const page = frame.contentDocument;
  if (!page) return;
  const end = Date.now() + 8000;
  while (
    still() &&
    Date.now() < end &&
    !page.body?.querySelector("h1, h2, main, form, [data-part]")
  )
    await next();
  await page.fonts?.ready;
  const ending = page
    .getAnimations()
    .filter(
      (one) =>
        one.timeline === page.timeline && Number.isFinite(one.effect?.getTiming().iterations ?? 1),
    )
    .map((one) => one.finished.catch(() => undefined));
  await Promise.race([Promise.all(ending), new Promise((done) => window.setTimeout(done, 1200))]);
}

/**
 * A running page inside a page. The size of the stage follows from the room that it has and from nothing
 * else: another page, another window or a page that fails changes what is in it and moves nothing around it.
 */
export function Stage({ src, title, window: seen, still, onReady }: StageProps) {
  const box = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState<Running[]>([]);
  const count = useRef(0);
  const { width, height } = seen;

  useEffect(() => {
    if (src === null) return;
    count.current += 1;
    const next = { key: count.current, src, ready: false };
    // The page that is seen stays until the next one is there. One that never came to be seen goes.
    setRunning((now) => [...now.filter((one) => one.ready).slice(-1), next]);
  }, [src]);

  // The scale is set here and not in the markup, because a strict policy refuses styles in the markup.
  useEffect(() => {
    const place = box.current;
    if (!place) return;
    const fit = () => {
      const narrow = place.clientWidth < 640;
      const scale = Math.min(
        1,
        place.clientWidth / width,
        narrow && width < 640 ? 1 : place.clientHeight / height,
      );
      place.style.setProperty("--stage-width", `${width}px`);
      place.style.setProperty(
        "--stage-height",
        `${narrow && width < 640 ? place.clientHeight / scale : height}px`,
      );
      place.style.setProperty("--stage-scale", String(scale));
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(place);
    return () => watch.disconnect();
  }, [width, height]);

  const loaded = async (frame: HTMLIFrameElement, key: number) => {
    await drawn(frame, () => frame.isConnected);
    if (!frame.isConnected) return;
    onReady?.(frame);
    setRunning((now) => now.map((one) => (one.key === key ? { ...one, ready: true } : one)));
    window.setTimeout(() => setRunning((now) => now.filter((one) => one.key >= key)), 400);
  };
  return (
    <div ref={box} className="ledger-stage" data-window={width < 640 ? "phone" : "desktop"}>
      <div className="ledger-stage-still" data-over={running.some((one) => one.ready) || undefined}>
        {still}
      </div>
      {running.map((one) => (
        <iframe
          key={one.key}
          src={one.src}
          title={title}
          className="ledger-stage-page"
          data-ready={one.ready || undefined}
          onLoad={(event) => void loaded(event.currentTarget, one.key)}
        />
      ))}
    </div>
  );
}
