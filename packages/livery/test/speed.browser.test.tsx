import "@openlinkos/livery/base.css";
import {
  LineChart,
  LiveryProvider,
  Sparkline,
  StatusStrip,
  Table,
  Toasts,
  toast,
} from "@openlinkos/livery";
import type { MotionSetting } from "@openlinkos/livery-spec";
import { type ReactNode, useState } from "react";
import { flushSync } from "react-dom";
import { expect, test } from "vitest";
import { render } from "vitest-browser-react";

// How long the browser is held up by what a style moves. The figures are written to the console;
// what is asked for is far above them, because the machines that run this differ.

interface Speed {
  /** From the change until the browser could answer again: script, style and layout. */
  readonly blocked: number;
  /** The frames that follow. */
  readonly median: number;
  readonly worst: number;
  readonly late: number;
}

const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));

/** Changes something several times and looks at the 30 frames after each change. */
async function measure(name: string, next: (round: number) => void): Promise<Speed> {
  const blocked: number[] = [];
  const gaps: number[] = [];
  for (let round = 0; round < 6; round++) {
    for (let still = 0; still < 20; still++) await frame();
    const start = performance.now();
    flushSync(() => next(round));
    // What a store tells the page, and what an effect does with it, comes in the next task.
    await new Promise((resolve) => setTimeout(resolve));
    document.body.getBoundingClientRect();
    blocked.push(performance.now() - start);
    let last = await frame();
    for (let count = 0; count < 30; count++) {
      const now = await frame();
      gaps.push(now - last);
      last = now;
    }
  }
  const inOrder = (list: number[]) => list.toSorted((a, b) => a - b);
  const speed = {
    blocked: inOrder(blocked)[3] ?? 0,
    median: inOrder(gaps)[Math.floor(gaps.length / 2)] ?? 0,
    worst: Math.max(...gaps),
    late: gaps.filter((gap) => gap > 25).length,
  };
  const { blocked: held, median, worst, late } = speed;
  console.info(
    `speed: ${name}: ${held.toFixed(1)} ms held, frames of ${median.toFixed(1)} ms, the longest ` +
      `${worst.toFixed(1)} ms, ${late} of ${gaps.length} late`,
  );
  return speed;
}

function expectFluent({ blocked, median }: Speed, most: number) {
  expect(blocked, "how long the change holds up the browser").toBeLessThan(most);
  expect(median, "how long a frame takes in the middle").toBeLessThan(20);
}

/** Gives the page of a test its next state. */
let change: (round: number) => void = () => {};

interface PageProps {
  readonly motion: MotionSetting;
  readonly children: (round: number) => ReactNode;
}

function Page({ motion, children }: PageProps) {
  const [round, setRound] = useState(0);
  change = (next) => setRound(next + 1);
  return <LiveryProvider motion={motion}>{children(round)}</LiveryProvider>;
}

/** With and without movement, so that what it costs can be read from the figures. */
const settings = ["none", "full"] as const;

const machines = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `machine-${index}`,
    load: (index * 7919) % 5_003,
    region: ["Frankfurt", "Ashburn", "Tokyo"][index % 3] ?? "",
  }));

const sorted = (rows: ReturnType<typeof machines>) => (round: number) => (
  <Table
    label="Machines"
    rows={rows}
    sort={{ column: "load", direction: round % 2 ? "descending" : "ascending" }}
    onSortChange={() => {}}
    selectable
    columns={[
      { id: "name", label: "Name", cell: ({ id }) => id },
      {
        id: "load",
        label: "Load",
        kind: "number",
        cell: ({ load }) => load,
        sortValue: ({ load }) => load,
      },
      { id: "region", label: "Region", cell: ({ region }) => region },
    ]}
  />
);

test.each(settings)("a table with 5,000 rows is sorted: %s", async (motion) => {
  await render(<Page motion={motion}>{sorted(machines(5_000))}</Page>);
  expectFluent(await measure(`5,000 rows sorted, ${motion}`, change), 250);
});

test.each(settings)("a table with 90 rows, all drawn, is sorted: %s", async (motion) => {
  await render(<Page motion={motion}>{sorted(machines(90))}</Page>);
  expectFluent(await measure(`90 rows sorted, ${motion}`, change), 250);
});

test.each(settings)("200 messages come: %s", async (motion) => {
  await render(<Page motion={motion}>{() => <Toasts />}</Page>);
  const speed = await measure(`200 toasts, ${motion}`, (round) => {
    for (let index = 0; index < 200; index++) {
      toast({ title: `Message ${round} ${index}`, status: "success" });
    }
  });
  expectFluent(speed, 400);
});

const start = Date.parse("2026-03-01T00:00:00Z");
const points = (shift: number) =>
  Array.from({ length: 10_000 }, (_, index) => ({
    at: new Date(start + (index + shift * 200) * 60_000).toISOString(),
    value: 50 + 30 * Math.sin((index + shift * 200) / 180) + ((index * 31) % 17),
  }));

test.each(settings)("charts with 10,000 points get other data: %s", async (motion) => {
  const data = [0, 1, 2, 3, 4, 5, 6].map((round) => {
    const all = points(round);
    return {
      series: [{ id: "a", label: "a", points: all }],
      values: all.map(({ value }) => value),
      checks: all.slice(0, 90).map(({ at }, index) => ({
        id: at,
        start: at,
        status: (index + round) % 17 === 0 ? ("danger" as const) : ("success" as const),
      })),
    };
  });
  await render(
    <Page motion={motion}>
      {(round) => (
        <>
          <LineChart label="Load" measure="percent" series={data[round]?.series ?? []} />
          <Sparkline label="Load" values={data[round]?.values ?? []} />
          <StatusStrip label="Checks" items={data[round]?.checks ?? []} />
        </>
      )}
    </Page>,
  );
  expectFluent(await measure(`charts with 10,000 points, ${motion}`, change), 400);
});
