import { type ReactNode, Suspense, startTransition, useEffect, useRef, useState } from "react";
import { whenIdle } from "../delivery/idle.ts";

interface NearProps {
  /** What comes when one is about to see it. With `lazy` its script is fetched then as well. */
  readonly children: ReactNode;
  /** Keeps the place, as high as what will stand there. */
  readonly className?: string;
}

/**
 * Something that a page can be read without: it is large, it moves, or it answers to a pointer. The
 * HTML of the page has only its place. It comes when the page has been drawn, the browser has nothing
 * else to do, and one is about to see it.
 */
export function Near({ children, className }: NearProps) {
  const place = useRef<HTMLDivElement>(null);
  const [isNear, setNear] = useState(false);
  useEffect(() => {
    if (!place.current) return;
    let stop = () => {};
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        watcher.disconnect();
        stop = whenIdle(() => startTransition(() => setNear(true)));
      },
      { rootMargin: "600px" },
    );
    watcher.observe(place.current);
    return () => {
      watcher.disconnect();
      stop();
    };
  }, []);
  return (
    <div ref={place} className={className}>
      {isNear && <Suspense>{children}</Suspense>}
    </div>
  );
}
