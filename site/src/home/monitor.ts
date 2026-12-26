import { useState } from "react";

// What the monitor on the first page shows: one check in five minutes, for three hours.

/** Slower than this, somebody is told. In milliseconds. */
export const limit = 600;

const values = [
  212,
  204,
  221,
  209,
  215,
  198,
  207,
  219,
  231,
  224,
  216,
  208,
  226,
  238,
  229,
  241,
  252,
  247,
  263,
  281,
  274,
  302,
  338,
  391,
  446,
  512,
  574,
  668,
  742,
  null,
  null,
  null,
  null,
];
/** What comes when somebody checks again. */
const later = [238, 214, 209, 217, 205, 211];
const start = Date.parse("2026-12-25T06:20:00Z");
const momentOf = (index: number) => new Date(start + index * 300_000).toISOString();
const lost = values.indexOf(null);

export interface Monitor {
  readonly status: "down" | "up" | "paused";
  readonly response: number;
  readonly points: readonly { readonly at: string; readonly value: number | null }[];
  readonly outage: { readonly start: string; readonly end: string };
  readonly isChecking: boolean;
  readonly check: () => void;
  readonly pause: () => void;
}

/** The monitor. It is down, and up again when somebody checks. */
export function useMonitor(): Monitor {
  const [count, setCount] = useState(0);
  const [isChecking, setChecking] = useState(false);
  const [isPaused, setPaused] = useState(false);
  const all = [...values, ...Array.from({ length: count }, (_, one) => later[one % 6] ?? 210)];
  const check = () => {
    setChecking(true);
    setTimeout(() => {
      setPaused(false);
      setChecking(false);
      setCount(count + 1);
    }, 900);
  };
  return {
    status: isPaused ? "paused" : count > 0 ? "up" : "down",
    response: (count > 0 ? all.at(-1) : all[lost - 1]) ?? 0,
    points: all.map((value, index) => ({ at: momentOf(index), value })),
    outage: { start: momentOf(lost), end: momentOf(values.length - 1 + Math.min(count, 1)) },
    isChecking,
    check,
    pause: () => setPaused(!isPaused),
  };
}
