import { Time } from "@openlinkos/livery";
import { useOpened } from "../delivery/opened.ts";
import type { Example } from "../example.ts";

const minute = 60_000;

/** Writes the moment that is so many minutes away from now. */
function useAway(): (minutes: number) => string {
  const opened = useOpened();
  return (minutes) => new Date(opened + minutes * minute).toISOString();
}

export const examples: readonly Example[] = [
  {
    title: "As seen from now",
    Show: () => {
      const away = useAway();
      return (
        <>
          {[0, -0.6, -3, -130, -60 * 30, -60 * 24 * 5, -60 * 24 * 40, 45, 60 * 24 * 2].map(
            (minutes) => (
              <Time key={minutes} at={away(minutes)} />
            ),
          )}
        </>
      );
    },
  },
  {
    title: "Exact, the day, the time",
    Show: () => {
      const away = useAway();
      return (
        <>
          <Time at={away(-130)} format="exact" />
          <Time at={away(-130)} format="day" />
          <Time at={away(-130)} format="time" />
        </>
      );
    },
  },
  {
    title: "A day that is the same everywhere",
    Show: () => {
      const away = useAway();
      return (
        <>
          <Time at="2026-03-01" format="day" />
          <Time at={away(60 * 24).slice(0, 10)} />
        </>
      );
    },
  },
  {
    title: "In a sentence",
    Show: () => {
      const away = useAway();
      return (
        <p>
          The last backup finished <Time at={away(-130)} />, the next one starts{" "}
          <Time at={away(600)} />.
        </p>
      );
    },
  },
  { title: "Not a moment", Show: () => <Time at="soon" /> },
];
