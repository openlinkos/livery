import { Field, LineChart, resolveTimeRange, TimeRangeInput } from "@openlinkos/livery";
import { useMemo, useState } from "react";
import type { Example } from "../example.ts";

/** A load that goes up and down with the hours of the day. */
function loadBetween(start: string, end: string) {
  const [first, last] = [Date.parse(start), Date.parse(end)];
  return Array.from({ length: 97 }, (_, index) => {
    const at = first + ((last - first) * index) / 96;
    const day = (at / 86_400_000) * 2 * Math.PI;
    return { at: new Date(at).toISOString(), value: Math.round(40 + 25 * Math.sin(day)) };
  });
}

function WithChart() {
  const [range, setRange] = useState<string | null>("PT24H");
  const time = useMemo(() => resolveTimeRange(range), [range]);
  return (
    <>
      <Field label="Time" help={`Gives ${range ?? "null"}`}>
        <TimeRangeInput clearable value={range} onValueChange={setRange} />
      </Field>
      <LineChart
        label="Load of web-01"
        measure="percent"
        series={
          time ? [{ id: "load", label: "Load", points: loadBetween(time.start, time.end) }] : []
        }
        {...time}
      />
    </>
  );
}

export const examples: readonly Example[] = [
  { title: "Above a chart", Show: WithChart },
  {
    title: "Two moments, limits and other choices",
    Show: () => (
      <Field label="Time">
        <TimeRangeInput
          defaultValue="2026-03-03T08:00:00Z/2026-03-05T16:30:00Z"
          choices={["P1D", "P7D", "P90D"]}
          min="2026-01-01"
        />
      </Field>
    ),
  },
  {
    title: "Without a value",
    Show: () => <TimeRangeInput label="Created" placeholder="Any time" />,
  },
  {
    title: "Wrong, not available, and only to read",
    Show: () => (
      <>
        <Field label="Time" error="Choose at most 90 days.">
          <TimeRangeInput defaultValue="P1Y" />
        </Field>
        <TimeRangeInput label="Time" defaultValue="P7D" disabled />
        <TimeRangeInput label="Time" defaultValue="P7D" readOnly />
      </>
    ),
  },
];
