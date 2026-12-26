import "@openlinkos/livery/base.css";
import {
  Diff,
  IconButton,
  implementation,
  LineChart,
  LiveryProvider,
  Table,
  type TableColumn,
  Terminal,
  Tree,
} from "@openlinkos/livery";
import { settled } from "@openlinkos/livery-conformance";
import type { DiffProps, MotionSetting } from "@openlinkos/livery-spec";
import { Profiler, type ReactNode, useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { countForced } from "./shared/counted.ts";
import { restyled } from "./shared/restyled.ts";

// What the documents allow for one frame, see docs/spec/performance.md. Everything here is counted
// and nothing is timed, so a machine that does ten other things finds the same.

const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));

let commits = 0;
/** How often React has changed the page since the last question. */
const taken = () => {
  const now = commits;
  commits = 0;
  return now;
};

/** Gives the page of a test its next state. */
let change: (round: number) => void = () => {};

function Page({
  motion = "full",
  children,
}: {
  readonly motion?: MotionSetting;
  readonly children: (round: number) => ReactNode;
}) {
  const [round, setRound] = useState(0);
  change = setRound;
  return (
    // In a zone that no machine for tests is in. For its own, the calendar need not be asked.
    <LiveryProvider motion={motion} timeZone="Pacific/Chatham">
      <Profiler id="page" onRender={() => commits++}>
        {children(round)}
      </Profiler>
    </LiveryProvider>
  );
}

const forced: ReturnType<typeof countForced>[] = [];
const count = () => {
  const counter = countForced();
  forced.push(counter);
  return counter;
};
afterEach(() => {
  vi.useRealTimers();
  for (const counter of forced.splice(0)) counter.stop();
  vi.restoreAllMocks();
});

interface Machine {
  readonly id: string;
  readonly load: number;
}
const machines: readonly Machine[] = Array.from({ length: 1_284 }, (_, index) => ({
  id: `machine-${index}`,
  load: (index * 7919) % 1_283,
}));
const columns: readonly TableColumn<Machine>[] = [
  { id: "name", label: "Name", cell: ({ id }) => id },
  {
    id: "load",
    label: "Load",
    kind: "number",
    cell: ({ load }) => load,
    sortValue: ({ load }) => load,
  },
  { id: "more", label: "More", cell: ({ id }) => <IconButton icon="more" label={`Of ${id}`} /> },
];
const table = (round: number) => (
  <Table
    label="Machines"
    rows={machines}
    columns={columns}
    selectable
    sort={{ column: "load", direction: round % 2 ? "descending" : "ascending" }}
    onSortChange={() => {}}
  />
);
const part = (name: string) => document.querySelectorAll<HTMLElement>(`[data-livery="${name}"]`);

test("a table of 1,284 rows is scrolled: one drawing and at most two layouts for a frame", async () => {
  await page.viewport(1280, 800);
  await render(<Page>{table}</Page>);
  await settled();
  const [box] = part("table.scroll");
  if (!box) throw new Error("There is no table");
  // When nothing has scrolled for a moment, one more drawing says that it stands still. Between two
  // frames of a busy machine such a moment passes as well, so here it passes when the test says so.
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  // The first frames tell it how high its rows are.
  box.scrollTop = 200;
  await settled();
  vi.advanceTimersByTime(1_000);
  await settled();
  taken();
  const { count: layouts } = count();
  const frames = 40;
  for (let step = 0; step < frames; step++) {
    box.scrollTop += step < 30 ? 40 : -40;
    await frame();
  }
  expect(taken(), "drawings").toBeLessThanOrEqual(frames);
  vi.advanceTimersByTime(1_000);
  await frame();
  expect(taken(), "drawings when it stands still again").toBeLessThanOrEqual(1);
  expect(layouts(), "layouts that a script has asked for").toBeLessThanOrEqual(frames * 2);
  expect(part("table.row").length, "rows that are there").toBeLessThan(60);
  expect(document.querySelectorAll("*").length, "elements that are there").toBeLessThan(2_500);
});

/** Rows with something under them, of heights that nothing can know before it is drawn. */
const heights = { "machine-6": 120, "machine-16": 340, "machine-26": 760 } as const;
const isOpenable = (id: string): id is keyof typeof heights => id in heights;
const withDetails = (openRows: readonly string[], grown = 0) => (
  <Table
    label="Machines"
    rows={machines}
    columns={columns}
    selectable
    rowDetail={({ id }) =>
      isOpenable(id) && (
        <div style={{ blockSize: heights[id] + (id === "machine-6" ? grown : 0) }}>
          Details of {id}
        </div>
      )
    }
    openRows={openRows}
    onOpenRowsChange={() => {}}
  />
);

/** Where each row stands that is drawn, by its name. */
const places = () =>
  new Map(
    [...part("table.row")].map((row) => [
      row.querySelector("th")?.textContent ?? "",
      row.getBoundingClientRect().top,
    ]),
  );

/** Until a frame has been drawn: what a list finds out about its rows on the way is done by then. */
const drawn = async () => {
  await frame();
  await new Promise((resolve) => setTimeout(resolve));
};

/** Scrolls by steps and says by how much rows went another way than they should. */
async function scrolled(box: HTMLElement, steps: number, by: number): Promise<number> {
  let worst = 0;
  for (let step = 0; step < steps; step++) {
    const before = places();
    box.scrollTop += by;
    await drawn();
    for (const [name, top] of places()) {
      const was = before.get(name);
      if (was !== undefined) worst = Math.max(worst, Math.abs(was - by - top));
    }
  }
  return worst;
}

test("a table with three open rows of other heights is scrolled as cheaply as one without", async () => {
  await page.viewport(1280, 800);
  await render(<Page>{() => withDetails(Object.keys(heights))}</Page>);
  await settled();
  const [box] = part("table.scroll");
  if (!box) throw new Error("There is no table");
  box.scrollTop = 200;
  await settled();
  taken();
  const { count: layouts, stop } = count();
  const frames = 60;
  for (let step = 0; step < frames; step++) {
    box.scrollTop += step < 45 ? 40 : -40;
    await frame();
  }
  expect(taken(), "drawings").toBeLessThanOrEqual(frames + 6);
  expect(layouts(), "layouts that a script has asked for").toBeLessThanOrEqual(frames * 2);
  stop();
  expect(part("table.row").length, "rows that are there").toBeLessThan(60);
  expect(part("table.detail").length, "details that are there").toBeLessThan(4);
  expect(document.querySelectorAll("*").length, "elements that are there").toBeLessThan(2_500);
});

test("rows go as far as a person scrolls, also past what is open and was never seen", async () => {
  await page.viewport(1280, 800);
  await render(<Page>{() => withDetails(Object.keys(heights))}</Page>);
  await settled();
  const [box] = part("table.scroll");
  if (!box) throw new Error("There is no table");
  // Below all of them at once, so that how high they are is still a guess, and up from there.
  box.scrollTop = 6_000;
  await settled();
  expect(await scrolled(box, 140, -40), "pixels that a row went astray, up").toBeLessThan(2);
  expect(await scrolled(box, 60, 40), "pixels that a row went astray, down").toBeLessThan(2);
});

test("a row in a long table is opened with a few drawings, and nothing above it moves", async () => {
  await page.viewport(1280, 800);
  await render(
    <Page>{(round) => withDetails(round % 2 ? ["machine-16"] : [], round > 1 ? 200 : 0)}</Page>,
  );
  await settled();
  const [box] = part("table.scroll");
  if (!box) throw new Error("There is no table");
  box.scrollTop = 300;
  await settled();
  taken();
  const { count: layouts, stop } = count();
  const before = places();
  const { scrollTop } = box;
  change(1);
  await vi.waitFor(() => expect(document.getAnimations().length).toBeGreaterThan(3));
  await vi.waitFor(() => expect(document.getAnimations()).toEqual([]), { timeout: 5_000 });
  await frame();
  // It is opened, its height is found, the lines that are out of view go, and all have arrived.
  expect(taken(), "drawings").toBeLessThan(8);
  expect(layouts(), "layouts that a script has asked for").toBeLessThan(16);
  stop();
  expect(box.scrollTop, "how far it is scrolled").toBe(scrollTop);
  const now = places();
  for (const name of ["machine-8", "machine-12", "machine-16"]) {
    expect(now.get(name), name).toBe(before.get(name));
  }
  expect((now.get("machine-17") ?? 0) - (before.get("machine-17") ?? 0), "below").toBeGreaterThan(
    heights["machine-16"],
  );
});

test("what grows in an open row out of view above moves nothing that is in view", async () => {
  await page.viewport(1280, 800);
  await render(<Page>{(round) => withDetails(["machine-6"], round * 90)}</Page>);
  await settled();
  const [box] = part("table.scroll");
  if (!box) throw new Error("There is no table");
  // Just below it, where it is drawn and out of view.
  box.scrollTop = 7 * 40 + heights["machine-6"] + 80;
  await settled();
  expect(part("table.detail"), "it is drawn").toHaveLength(1);
  const before = places();
  for (const round of [1, 2, 1, 0]) {
    change(round);
    // React changes the page when it can, which may be just after one frame was drawn.
    await drawn();
    await drawn();
    expect(places().get("machine-12"), `in round ${round}`).toBe(before.get("machine-12"));
  }
});

test("a row that is scrolled into view gives no other row another style", async () => {
  await page.viewport(1280, 800);
  await render(<Page>{table}</Page>);
  await settled();
  const [box] = part("table.scroll");
  if (!box) throw new Error("There is no table");
  box.scrollTop = 200;
  await settled();
  const all = document.querySelectorAll("*").length;
  const [row] = part("table.row");
  const inRow = row?.querySelectorAll("*").length ?? 0;
  const counts = await restyled(async () => {
    for (let step = 0; step < 20; step++) {
      box.scrollTop += 40;
      await frame();
    }
  });
  expect(counts.length, "how often styles were worked out").toBeGreaterThan(10);
  expect(all, "elements that are there").toBeGreaterThan(inRow * 20);
  // One row comes, and the next one is on its way.
  expect(Math.max(...counts), "elements with another style").toBeLessThan(inRow * 5);
});

const fleet = [
  { id: "all", label: "All" },
  ...Array.from({ length: 2_000 }, (_, index) => ({
    id: `machine-${index}`,
    label: `machine-${index}`,
    parent: "all",
    icon: "machine" as const,
    ...(index === 1_500 && { status: "info" as const, statusLabel: "Terminal open" }),
  })),
];

test("a tree of 2,000 entries draws whole only what is near, and again only what is another", async () => {
  await page.viewport(1280, 800);
  await render(
    <Page>
      {(round) => (
        <Tree
          label="Machines"
          items={fleet}
          defaultOpenItems={["all"]}
          selectable
          // Written in place, as a project does: another function at every drawing of the page.
          itemActions={({ id }) => <IconButton icon="edit" label={`Edit ${id}, ${round}`} />}
        />
      )}
    </Page>,
  );
  await settled();
  const entries = part("tree.entry");
  expect(entries.length, "entries that are there").toBe(2_001);
  expect(part("tree.actions").length, "entries that are drawn whole").toBeLessThan(120);
  expect(entries[1_501]?.getAttribute("aria-label"), "what one says that is not").toBe(
    "machine-1500 Terminal open",
  );

  /** The entries in which anything changes while something happens. */
  const changed = async (happens: () => unknown) => {
    const found = new Set<Element>();
    const observer = new MutationObserver((records) => {
      for (const { target } of records) {
        const entry = (target as Element).closest('[data-livery="tree.entry"]');
        if (entry) found.add(entry);
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true });
    await happens();
    await settled();
    observer.disconnect();
    return found.size;
  };
  expect(await changed(() => change(1)), "changed by another function").toBeLessThan(120);
  // Itself, the one around it, and the one that Tab went to before.
  expect(await changed(() => userEvent.click(entries[4] as Element)), "by one choice").toBeLessThan(
    4,
  );
  await userEvent.keyboard("{End}");
  await vi.waitFor(() => expect(entries[2_000]?.querySelector("button")).not.toBeNull());
  await userEvent.keyboard("{Tab}");
  expect(entries[2_000]?.contains(document.activeElement), "the focus after End and Tab").toBe(
    true,
  );
});

test("a transition from page to page does not begin with a new style for everything", async () => {
  await render(<Page>{table}</Page>);
  await settled();
  const counts = await restyled(async () => {
    await document.startViewTransition(() => {}).finished;
  });
  expect(counts.length, "how often styles were worked out").toBeGreaterThan(1);
  expect(document.querySelectorAll("*").length, "elements that are there").toBeGreaterThan(300);
  expect(Math.max(...counts), "elements with another style").toBeLessThan(100);
});

test("rows that end their movement together do not lay out the page one after the other", async () => {
  await render(<Page>{table}</Page>);
  await settled();
  const { count: layouts } = count();
  change(1);
  await vi.waitFor(() => expect(document.getAnimations().length).toBeGreaterThan(20));
  await vi.waitFor(() => expect(document.getAnimations()).toEqual([]), { timeout: 5_000 });
  await frame();
  expect(layouts(), "layouts that a script has asked for").toBeLessThan(16);
  expect(part("table.row").length, "rows that are there").toBeLessThan(60);
});

test("thirty buttons with a tip are drawn once when they come", async () => {
  await render(
    <Page motion="none">
      {(round) =>
        round > 0 &&
        Array.from({ length: 30 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: they are all the same
          <IconButton key={index} icon="more" label={`More of ${index}`} />
        ))
      }
    </Page>,
  );
  taken();
  change(1);
  await settled();
  expect(part("icon-button")).toHaveLength(30);
  expect(taken(), "drawings").toBe(1);
});

test("the cursor goes through a chart without asking the calendar again", async () => {
  const start = Date.parse("2026-03-01T00:00:00Z");
  const points = Array.from({ length: 500 }, (_, index) => ({
    at: new Date(start + index * 600_000).toISOString(),
    value: 50 + 30 * Math.sin(index / 18),
  }));
  const series = [{ id: "load", label: "Load", points }];
  await render(
    <Page motion="none">{() => <LineChart label="Load" measure="percent" series={series} />}</Page>,
  );
  await settled();
  const [plot] = part("line-chart.plot");
  if (!plot) throw new Error("There is no plot");
  const asked = vi.spyOn(Intl.DateTimeFormat.prototype, "formatToParts");
  const places = 12;
  for (let step = 1; step <= places; step++) {
    await userEvent.hover(plot, { position: { x: step * 40, y: 30 } });
  }
  expect(part("line-chart.tooltip"), "the card at the cursor").toHaveLength(1);
  // The scale under the lines asks about thirty times for each step that it tries.
  expect(asked.mock.calls.length, "questions to the calendar").toBeLessThan(places * 5);
});

test("a recording gets smaller with its room, and its size is asked for once", async () => {
  const loops: string[] = [];
  const hear = ({ message }: ErrorEvent) => {
    if (message.includes("ResizeObserver")) loops.push(message);
  };
  window.addEventListener("error", hear);
  try {
    const recording = { columns: 80, rows: 12, events: [[0, "ready"]] } as const;
    await render(
      <Page>
        {(round) => (
          <div style={{ inlineSize: 900 - round * 60 }}>
            <Terminal label="Session" recording={recording} />
          </div>
        )}
      </Page>,
    );
    const drawn = () => document.querySelector(".xterm-screen")?.getBoundingClientRect().height;
    await expect.poll(() => drawn() ?? 0).toBeGreaterThan(0);
    await settled();
    const before = drawn() ?? 0;
    for (let round = 1; round <= 8; round++) {
      change(round);
      for (let still = 0; still < 3; still++) await frame();
    }
    expect(drawn(), "the height of the text").toBeLessThan(before);
    expect(loops, "sizes that change what they were asked for").toEqual([]);
  } finally {
    window.removeEventListener("error", hear);
  }
});

const twoThousand = (first: string) =>
  Array.from({ length: 2000 }, (_, line) => `${first} ${line}\n`);

/** A change every fifteen lines, so that no change has as many lines as a box holds. */
const changedAllOver = (word: string) =>
  Array.from({ length: 15_000 }, (_, line) =>
    line % 15 === 0 ? `${word} ${line}\n` : `line ${line}\n`,
  ).join("");
const manyHunks = Array.from({ length: 400 }, (_, hunk) => {
  const first = hunk * 50 + 1;
  const changed = twoThousand("").slice(0, 5);
  return [
    `@@ -${first},8 +${first},8 @@ part ${hunk}\n`,
    ...changed.map((line) => `-old${line}`),
    ...changed.map((line) => `+new${line}`),
    " same\n".repeat(3),
  ].join("");
}).join("");

const long: readonly [string, number, DiffProps][] = [
  [
    "two texts with nothing in common",
    4000,
    { before: twoThousand("old").join(""), after: twoThousand("new").join("") },
  ],
  [
    "two texts that differ all over",
    2000,
    { before: changedAllOver("old"), after: changedAllOver("new") },
  ],
  [
    "a patch of one place",
    4000,
    {
      patch: ["@@ -1,2000 +1,2000 @@\n", ...twoThousand("-old"), ...twoThousand("+new")].join(""),
    },
  ],
  ["a patch of many places", 4000, { patch: manyHunks }],
];

test.each(long)(
  "the lines of a long comparison are worked out when they come near: %s",
  async (_, count, props) => {
    await render(<Page>{() => <Diff {...props} />}</Page>);
    await settled();
    const all = [...part("diff.deletion"), ...part("diff.insertion")];
    expect(all, "lines that can be found and read out").toHaveLength(count);
    const isWorkedOut = (line: Element | undefined) =>
      line?.checkVisibility({ contentVisibilityAuto: true });
    const workedOut = () => all.filter(isWorkedOut).length;
    expect(isWorkedOut(all[0]), "the first line").toBe(true);
    expect(workedOut(), "lines that are worked out").toBeLessThanOrEqual(400);
    const [box] = part("diff.scroll");
    box?.scrollTo({ top: box.scrollHeight });
    await expect.poll(() => isWorkedOut(all.at(-1)), { message: "the last line" }).toBe(true);
    // Some boxes are higher than was expected, so the end is reached in more than one step.
    box?.scrollTo({ top: box.scrollHeight });
    await settled();
    const { bottom = 0 } = all.at(-1)?.getBoundingClientRect() ?? {};
    expect(bottom, "the end of the last line").toBeLessThanOrEqual(
      (box?.getBoundingClientRect().bottom ?? 0) + 1,
    );
    expect(workedOut(), "lines that are worked out at the end").toBeLessThanOrEqual(400);
  },
);

test("nothing is drawn and nothing is asked while nobody does anything", async () => {
  const { LiveIndicator, Sparkline } = implementation;
  await render(
    <Page>
      {(round) => (
        <>
          <LiveIndicator />
          <Sparkline label="Load" values={[1, 4, 2, 8]} />
          {table(round)}
        </>
      )}
    </Page>,
  );
  await settled();
  taken();
  const { count: layouts } = count();
  for (let still = 0; still < 30; still++) await frame();
  expect(taken(), "drawings").toBe(0);
  expect(layouts(), "layouts that a script has asked for").toBe(0);
});
