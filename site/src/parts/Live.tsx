import { useEffect, useRef, useState } from "react";
import { useLooks } from "../looks.ts";
import { stillAddress, type View } from "../place.ts";

interface LiveProps {
  /** The address of the screen, such as `/pages/console/overview`. */
  readonly path: string;
  /** What it shows, for those who do not see it. */
  readonly label: string;
  /** The style that it wears, when that is not the one of the site. */
  readonly style?: string;
  /** It shows something that is open, which only its application can. */
  readonly isAwake?: boolean;
}

/**
 * A screen of a page set as it is, in a window of its own, so that it is as wide as its room and not
 * as the window around it. It is HTML and a style sheet until somebody points at it, see
 * `delivery/asleep.ts`, and changes its look with the site.
 */
export function Live({ path, label, style, isAwake }: LiveProps) {
  const { place } = useLooks();
  const view: View = style ? { ...place.view, style } : place.view;
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(view);
  latest.current = view;
  // As it was at first. What is chosen after that is said to it, so that it need not load again.
  const [address] = useState(() => stillAddress(path, view, isAwake));

  const tell = () => frame.current?.contentWindow?.postMessage(latest.current, location.origin);
  useEffect(tell, [JSON.stringify(view)]);

  return (
    <div className="live">
      <iframe ref={frame} title={label} src={address} loading="lazy" onLoad={tell} />
    </div>
  );
}
