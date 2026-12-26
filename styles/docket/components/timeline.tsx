import type { ReactNode } from "react";
import type { Tone } from "../lib/tone";

export interface TimelineProps {
  /** The latest first. `tone` is there when the state changed with it. */
  events: {
    key: string;
    /** The day or the time, as short as it can be. */
    at: string;
    what: ReactNode;
    /** Who did it, or what is known besides. */
    with?: ReactNode;
    tone?: Tone;
  }[];
}

/** What happened to a matter. The time is read first, because the question is how long ago. */
export function Timeline({ events }: TimelineProps) {
  return (
    <ol className="docket-timeline">
      {events.map((event) => (
        <li key={event.key} data-tone={event.tone}>
          <time>{event.at}</time>
          <p>
            <b>{event.what}</b>
            {event.with && <span>{event.with}</span>}
          </p>
        </li>
      ))}
    </ol>
  );
}
