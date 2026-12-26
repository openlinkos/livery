import { Field, SegmentedControl } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const spans = [
  { id: "hour", label: "Hour" },
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
] as const;
const runs = [
  { id: "all", label: "All", count: 1240 },
  { id: "failed", label: "Failed", count: 3 },
  { id: "waiting", label: "Waiting", count: 0 },
] as const;
const looks = [
  { id: "system", label: "跟随系统", icon: "system" },
  { id: "light", label: "浅色", icon: "light" },
  { id: "dark", label: "深色", icon: "dark" },
] as const;

function Filter() {
  const [state, setState] = useState("failed");
  const count = runs.find(({ id }) => id === state)?.count;
  return (
    <>
      <SegmentedControl label="Which runs" items={runs} value={state} onValueChange={setState} />
      <span>There are {count}.</span>
    </>
  );
}

export const examples: readonly Example[] = [
  {
    title: "In a form",
    Show: () => (
      <Field label="Span" help="How far back the chart goes.">
        <SegmentedControl items={spans} defaultValue="day" />
      </Field>
    ),
  },
  { title: "Above a list", Show: Filter },
  {
    title: "With icons",
    Show: () => <SegmentedControl label="外观" items={looks} defaultValue="light" />,
  },
  {
    title: "Not accepted",
    Show: () => (
      <Field label="Span" error="There is no data for more than a week.">
        <SegmentedControl items={spans} defaultValue="month" />
      </Field>
    ),
  },
  {
    title: "Read-only, not available, and one that is not",
    Show: () => (
      <>
        <SegmentedControl label="Read-only" items={spans} defaultValue="day" readOnly />
        <SegmentedControl label="Not available" items={spans} defaultValue="day" disabled />
        <SegmentedControl
          label="One that is not"
          items={spans.map((span) => ({ ...span, disabled: span.id === "month" }))}
        />
      </>
    ),
  },
];
