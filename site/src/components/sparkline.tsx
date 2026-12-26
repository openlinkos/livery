import { Sparkline } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const load = [12, 14, 13, 18, 22, 19, 24, 31, 28, 26, 33, 41, 38, 35, 29, 27, 31, 30, 26, 24];

export const examples: readonly Example[] = [
  {
    title: "The course of a figure",
    Show: () => <Sparkline label="Load of api-gateway" values={load} measure="percent" />,
  },
  {
    title: "Where nothing was measured there is a gap, and a value alone is a dot",
    Show: () => (
      <Sparkline
        label="Response time"
        values={[380, 402, 395, null, null, 640, null, 410, 398, 405]}
        unit="ms"
      />
    ),
  },
  {
    title: "A course that is good or bad news",
    Show: () => (
      <>
        {(["neutral", "info", "success", "warning", "danger"] as const).map((status) => (
          <Sparkline key={status} label={`Load, ${status}`} values={load} status={status} />
        ))}
      </>
    ),
  },
  {
    title: "One value, always the same, and nothing at all",
    Show: () => (
      <>
        <Sparkline label="One value" values={[7]} />
        <Sparkline label="Always the same" values={[7, 7, 7, 7]} />
        <Sparkline label="Nothing" values={[null, null]} />
      </>
    ),
  },
  {
    title: "Ten thousand values",
    Show: () => (
      <Sparkline
        label="Requests"
        values={Array.from(
          { length: 10_000 },
          (_, index) => 50 + 30 * Math.sin(index / 900) + 14 * Math.sin(index * 1.7),
        )}
      />
    ),
  },
];
