import "@openlinkos/livery/base.css";
import {
  Button,
  Callout,
  Card,
  Collapsible,
  CopyButton,
  Dialog,
  Field,
  Form,
  Grid,
  LineChart,
  LiveryProvider,
  Meter,
  NavList,
  Page,
  PageHeader,
  SegmentedControl,
  Select,
  Sparkline,
  Stack,
  Stat,
  StatusBadge,
  settle,
  Table,
  TextInput,
  Timeline,
} from "@openlinkos/livery";
import { type MotionSetting, motionLimits } from "@openlinkos/livery-spec";
import { type ReactNode, useLayoutEffect, useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

// The mechanisms of movement, with the little that the base makes of them. That they work under any
// style is for the checks `motion/…` of the conformance suite.

let next: (step: number) => Promise<void> = async () => {};

function Steps({
  children,
  motion,
}: {
  children: (step: number) => ReactNode;
  motion: MotionSetting;
}) {
  const [step, setStep] = useState(0);
  next = async (to) => {
    setStep(to);
    // React draws in a task of its own, and the engine works right after it.
    await expect
      .poll(() => document.querySelector("[data-step]")?.getAttribute("data-step"))
      .toBe(String(to));
  };
  return (
    <LiveryProvider motion={motion}>
      <div data-step={step}>{children(step)}</div>
    </LiveryProvider>
  );
}

/** Draws the first step, at rest. */
async function begin(children: (step: number) => ReactNode, motion: MotionSetting = "full") {
  await render(<Steps motion={motion}>{children}</Steps>);
  await settle();
}

/** Measures the page, as a table and a chart do. The browser then knows how everything looks at rest. */
function Measured({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    void document.body.getBoundingClientRect().height;
  });
  return children;
}

const parts = (name: string, state = "") => [
  ...document.querySelectorAll<HTMLElement>(`[data-livery="${name}"]${state}`),
];
const part = (name: string, state = "") => {
  const [found] = parts(name, state);
  if (!found) throw new Error(`there is no ${name}${state}`);
  return found;
};
const variable = (element: Element, name: string) =>
  (element as HTMLElement).style.getPropertyValue(`--livery-${name}`);
const running = () =>
  document
    .getAnimations()
    .filter(
      ({ effect, playState }) =>
        playState === "running" && effect?.getComputedTiming().endTime !== Infinity,
    );

const callout = (
  <Callout status="warning" title="The disk is nearly full">
    <Field label="Name" required>
      <TextInput name="name" />
    </Field>
  </Callout>
);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("what goes", () => {
  test("is there until its movement has ended, and nothing can be done with it", async () => {
    await begin((step) => (
      <Stack>
        {step === 0 && callout}
        <Button>After</Button>
      </Stack>
    ));
    const [before] = parts("callout");
    const { top } = part("button").getBoundingClientRect();
    await next(1);
    const leaving = part("callout", "[data-ending-style]");
    expect(leaving, "the element itself, and no copy").toBe(before);
    expect(leaving.inert).toBe(true);
    expect(leaving.getAttribute("aria-hidden")).toBe("true");
    expect(leaving.querySelector("[id], [name], [required]"), "what must not be twice").toBeNull();
    expect(document.body.querySelector("[name]")).toBeNull();
    const place = part("button", ":not([data-ending-style])");
    await settle();
    expect(parts("callout")).toHaveLength(0);
    expect(place.getBoundingClientRect().top, "the room is given at once").toBeLessThan(top);
  });

  test("is gone at once when nothing moves", async () => {
    await begin((step) => <Stack>{step === 0 && callout}</Stack>, "none");
    await next(1);
    expect(parts("callout")).toHaveLength(0);
    expect(running()).toHaveLength(0);
  });

  test("is gone at once when the style moves nothing", async () => {
    const still = new CSSStyleSheet();
    still.replaceSync("* { transition: none !important; animation: none !important }");
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, still];
    try {
      await begin((step) => <Stack>{step === 0 && callout}</Stack>);
      await next(1);
      await expect.poll(() => parts("callout").length, { interval: 1 }).toBe(0);
    } finally {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((one) => one !== still);
    }
  });

  test("does not hold the focus", async () => {
    const rows = [1, 2, 3].map((id) => ({ id: `m${id}` }));
    await begin((step) => (
      <Table
        label="Machines"
        rows={step === 0 ? rows : rows.slice(1)}
        columns={[{ id: "name", label: "Name", cell: ({ id }) => id }]}
        rowActions={({ id }) => <Button>{`Delete ${id}`}</Button>}
      />
    ));
    page.getByRole("button", { name: "Delete m1" }).element().focus();
    await next(1);
    await expect.poll(() => document.activeElement?.closest("tr")?.textContent).toContain("m2");
    expect(document.activeElement?.closest("[data-ending-style]")).toBeNull();
  });

  test("comes back when it is wanted again before it has gone", async () => {
    await begin((step) => <Stack>{step !== 1 && callout}</Stack>);
    await next(1);
    await next(2);
    expect(parts("callout", ":not([data-ending-style])")).toHaveLength(1);
    await settle();
    expect(parts("callout")).toHaveLength(1);
  });

  test("is not kept when it would begin again", async () => {
    await begin((step) => (
      <Stack>
        {step === 0 && (
          <Card title="Ada">
            <iframe title="Another page" />
          </Card>
        )}
      </Stack>
    ));
    await next(1);
    expect(parts("card")).toHaveLength(0);
  });
});

describe("what comes", () => {
  test("has its turn in its list, and by the block of the page that it stands in", async () => {
    await render(
      <LiveryProvider>
        <Page header={<PageHeader title="Machines" />}>
          <Grid columns={3}>
            {Array.from({ length: 16 }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: they are only counted
              <Stat key={index} label={`${index}`} value={index} reference="now" />
            ))}
          </Grid>
        </Page>
      </LiveryProvider>,
    );
    const turns = parts("stat").map((stat) => Number(variable(stat, "index")));
    expect(turns.slice(0, 4)).toEqual([0, 1, 2, 3]);
    expect(Math.max(...turns), "nobody waits for ever").toBe(motionLimits.index);
    expect(variable(part("stat"), "turn")).toBe("0");
    expect(variable(parts("stat").at(-1) ?? document.body, "turn")).toBe("1");
    const grid = part("grid");
    expect(variable(grid, "stage")).toBe("1");
    expect(getComputedStyle(parts("stat")[1] ?? grid).transitionDelay).toMatch(/^0\.096s/);
    await settle();
    expect(document.querySelectorAll("[data-entering], [style*='--livery-index']")).toHaveLength(0);
    expect(variable(grid, "stage")).toBe("");
  });

  test("is something new only beside what was there already", async () => {
    const entries = (count: number) =>
      Array.from({ length: count }, (_, index) => ({ id: `${index}`, label: `Event ${index}` }));
    await begin((step) => <Timeline items={entries([2, 3, 30][step] ?? 0)} />);
    await next(1);
    expect(parts("timeline.entry", "[data-arriving]")).toHaveLength(1);
    await settle();
    await next(2);
    expect(parts("timeline.entry", "[data-arriving]"), "a new page of entries").toHaveLength(0);
  });

  test("comes also when a part has measured the page before", async () => {
    await begin((step) => <Stack>{step === 1 && <Measured>{callout}</Measured>}</Stack>);
    await next(1);
    const [opacity] = part("callout")
      .getAnimations()
      .filter((one) => (one as CSSTransition).transitionProperty === "opacity")
      .map(({ effect }) => (effect as KeyframeEffect).getKeyframes().map((frame) => frame.opacity));
    expect(opacity, "from nothing to all of it").toEqual(["0", "1"]);
  });

  test("can be used on its way", async () => {
    const press = vi.fn();
    await begin((step) => (
      <Stack>
        {step === 1 && (
          <Card title="Ada">
            <Button onPress={press}>Go</Button>
          </Card>
        )}
      </Stack>
    ));
    await next(1);
    const button = part("button");
    expect(button.closest("[data-entering]")).not.toBeNull();
    button.focus();
    expect(document.activeElement).toBe(button);
    const { left, top } = button.getBoundingClientRect();
    expect(button.contains(document.elementFromPoint(left + 8, top + 8))).toBe(true);
    button.click();
    expect(press).toHaveBeenCalledOnce();
  });

  test("a list that was ready before it was opened comes each time", async () => {
    await render(
      <LiveryProvider>
        <Field label="Region">
          <Select
            name="region"
            items={[
              { id: "eu", label: "Europe" },
              { id: "us", label: "America" },
            ]}
          />
        </Field>
      </LiveryProvider>,
    );
    await settle();
    const came = new Set<string | undefined>();
    const observer = new MutationObserver((records) => {
      for (const { target } of records) {
        const { entering, livery } = (target as HTMLElement).dataset;
        if (entering !== undefined) came.add(livery);
      }
    });
    observer.observe(document.body, { subtree: true, attributeFilter: ["data-entering"] });
    await userEvent.tab();
    await expect.poll(() => parts("select.popup")).toHaveLength(1);
    expect(part("select.popup").checkVisibility(), "it is ready, and nobody sees it").toBe(false);
    await settle();
    for (const time of ["first", "second"]) {
      came.clear();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => part("select.popup").checkVisibility()).toBe(true);
      await settle();
      expect([...came], `for the ${time} time`).toEqual(
        expect.arrayContaining(["select.popup", "select.option"]),
      );
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => part("select.popup").checkVisibility()).toBe(false);
    }
    observer.disconnect();
  });
});

describe("what stays", () => {
  const rows = [1, 2, 3].map((id) => ({ id: `m${id}` }));
  const sorted = (direction: "ascending" | "descending") => (
    <Table
      label="Machines"
      rows={rows}
      sort={{ column: "name", direction }}
      onSortChange={() => {}}
      columns={[{ id: "name", label: "Name", cell: ({ id }) => id, sortValue: ({ id }) => id }]}
    />
  );

  test("goes from the place that it had", async () => {
    await begin((step) => sorted(step ? "descending" : "ascending"));
    const [first] = parts("table.row");
    const { top } = first?.getBoundingClientRect() ?? new DOMRect();
    await next(1);
    if (!first) throw new Error("there is no row");
    expect(first.hasAttribute("data-moving")).toBe(true);
    expect(Number.parseFloat(variable(first, "move-y"))).toBeLessThan(0);
    for (const animation of first.getAnimations()) animation.currentTime = 0;
    expect(first.getBoundingClientRect().top, "at first").toBeCloseTo(top, 0);
    await settle();
    expect(first.getBoundingClientRect().top).toBeGreaterThan(top);
    expect(first.getAttribute("style") ?? "").not.toContain("--livery");
  });

  test("makes room for what comes", async () => {
    await begin((step) => (
      <Stack>
        {step === 1 && callout}
        <Card title="Ada">Below</Card>
      </Stack>
    ));
    await next(1);
    expect(part("card").hasAttribute("data-moving")).toBe(true);
  });

  test("stands still when more of it would move than one can follow", async () => {
    const cards = (from: number) =>
      Array.from({ length: motionLimits.moving + 1 }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: they change their places by it
          key={(index + from) % (motionLimits.moving + 1)}
          style={{ inlineSize: 4, blockSize: 4 }}
        />
      ));
    await begin((step) => <Stack gap="none">{cards(step)}</Stack>);
    await next(1);
    expect(document.querySelectorAll("[data-moving]")).toHaveLength(0);
  });

  test("shows where the choice came from", async () => {
    await begin((step) => (
      <>
        <SegmentedControl
          label="Range"
          value={step ? "month" : "hour"}
          items={[
            { id: "hour", label: "Hour" },
            { id: "month", label: "Whole month" },
          ]}
        />
        <NavList
          label="Main"
          current={step ? "b" : "a"}
          items={[
            { id: "a", label: "A", href: "#a" },
            { id: "b", label: "B", href: "#b" },
          ]}
        />
      </>
    ));
    await next(1);
    const option = part("segmented-control.option", "[data-selecting]");
    expect(option.hasAttribute("data-checked")).toBe(true);
    expect(Number.parseFloat(variable(option, "move-x"))).toBeLessThan(0);
    expect(Number(variable(option, "scale-x"))).toBeLessThan(1);
    expect(part("nav-list.entry", "[data-selecting]").textContent).toBe("B");
  });

  test("says that it says something else", async () => {
    await begin((step) => (
      <Stack>
        <StatusBadge status={step ? "danger" : "success"} label={step ? "Down" : "Up"} />
        <Meter label="Disk" value={step ? 80 : 20} />
      </Stack>
    ));
    await next(1);
    expect(part("status-badge").hasAttribute("data-changing")).toBe(true);
    const fill = part("meter.fill", "[data-moving]");
    expect(Number(variable(fill, "scale-x"))).toBeCloseTo(0.25, 1);
  });

  test("opens to its height", async () => {
    await begin(() => <Collapsible label="More">{"Words ".repeat(200)}</Collapsible>);
    const content = part("collapsible.content");
    // On a busy machine it is open before the click has come back.
    const height = () => content.getBoundingClientRect().height;
    const heights: number[] = [];
    content.addEventListener("transitionrun", ({ target }) => {
      if (target === content) heights.push(height());
    });
    await userEvent.click(part("collapsible.trigger"));
    await expect.poll(() => heights.length).toBeGreaterThan(0);
    await settle();
    expect(height()).toBeGreaterThan(heights[0] ?? Infinity);
  });
});

describe("a figure", () => {
  const stat = (value: number) => <Stat label="Requests" value={value} reference="today" />;

  test("rolls from digit to digit, and is the new one for everybody at once", async () => {
    await begin((step) => stat(step ? 1_240 : 1_199));
    const figure = part("stat.figure");
    const { width } = figure.getBoundingClientRect();
    await next(1);
    expect(figure.textContent).toBe("1,240");
    const rolling = figure.querySelector("[data-rolling]");
    expect(rolling?.getAttribute("data-rolling")).toBe("up");
    const digits = [...(rolling?.querySelectorAll("[data-digit]") ?? [])];
    expect(digits.map((digit) => [variable(digit, "from"), variable(digit, "to")])).toEqual([
      ["1", "2"],
      ["9", "4"],
      ["9", "0"],
    ]);
    expect(
      digits.map((digit) => variable(digit, "index")),
      "the last one goes first",
    ).toEqual(["2", "1", "0"]);
    const between = rolling?.getBoundingClientRect().width ?? 0;
    await settle();
    await expect.poll(() => figure.querySelector("[data-rolling]")).toBeNull();
    expect(figure.textContent).toBe("1,240");
    const range = document.createRange();
    range.selectNodeContents(figure);
    expect(range.getBoundingClientRect().width, "no jump at the end").toBeCloseTo(between, 0);
    expect(figure.getBoundingClientRect().width).toBeCloseTo(width, 0);
  });

  test("goes down when it is less, also when it has fewer digits", async () => {
    await begin((step) => stat(step ? 98 : 102));
    await next(1);
    expect(part("stat.figure").textContent).toBe("98");
    expect(document.querySelector("[data-rolling]")?.getAttribute("data-rolling")).toBe("down");
  });

  test("does not roll with less movement", async () => {
    await begin((step) => stat(step ? 2 : 1), "reduced");
    await next(1);
    expect(document.querySelector("[data-rolling]")).toBeNull();
  });
});

describe("a chart", () => {
  const start = Date.parse("2026-03-01T00:00:00Z");
  const points = (from: number, lift = 0) =>
    Array.from({ length: 30 }, (_, index) => ({
      at: new Date(start + (from + index) * 60_000).toISOString(),
      value: 50 + lift + 20 * Math.sin((from + index) / 5),
    }));
  const chart = (list: ReturnType<typeof points>) => (
    <LineChart label="Load" series={[{ id: "a", label: "a", points: list }]} max={100} />
  );

  test("moves on with the time", async () => {
    await begin((step) => chart(points(step * 3)));
    await next(1);
    const line = part("line-chart.line", "[data-moving]");
    expect(Number.parseFloat(variable(line, "move-x"))).toBeGreaterThan(0);
    expect(Number(variable(line, "scale-x"))).toBeCloseTo(1);
  });

  test("changes its shape when only its figures are others", async () => {
    await begin((step) => chart(points(0, step * 10)));
    await next(1);
    expect(part("line-chart.line", "[data-changing]").getAnimations()).toHaveLength(1);
  });

  test("is drawn anew for another time", async () => {
    await begin((step) => chart(points(step * 100_000)));
    await next(1);
    expect(parts("line-chart.series", "[data-ending-style]")).toHaveLength(1);
    expect(parts("line-chart.line", "[data-entering]")).toHaveLength(1);
  });

  test("has a card that goes with the cursor, and begins at its place", async () => {
    await begin(() => chart(points(0)));
    const plot = page.elementLocator(part("line-chart.plot"));
    await plot.hover({ position: { x: 100, y: 60 } });
    const card = () => part("line-chart.tooltip");
    await expect.poll(() => parts("line-chart.tooltip").length).toBe(1);
    const holder = card().parentElement;
    if (!holder) throw new Error("nothing holds the card");
    expect(holder.getAnimations(), "when it comes").toHaveLength(0);
    await settle();
    // On a busy machine the card has arrived before the hover has come back.
    const goes = vi.fn();
    holder.addEventListener("transitionrun", ({ target }) => target === holder && goes());
    await plot.hover({ position: { x: 300, y: 60 } });
    await expect.poll(() => goes).toHaveBeenCalledTimes(1);
  });

  test("has a last point that beats when it is new", async () => {
    await begin((step) => <Sparkline label="Load" values={[1, 2, 3, 2, 4, step + 3]} />);
    await next(1);
    expect(parts("sparkline.dot", "[data-arriving]")).toHaveLength(1);
  });
});

describe("an answer", () => {
  test("is seen on the button that was pressed", async () => {
    await begin(() => <CopyButton label="Copy the address" text="10.0.0.1" />);
    vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await userEvent.click(part("icon-button"));
    await expect.poll(() => part("icon-button").dataset.outcome).toBe("success");
    await settle();
    await expect.poll(() => part("icon-button").dataset.outcome).toBeUndefined();
  });

  test("is seen on the button of a form, when somebody waited for it", async () => {
    let answer: () => void = () => {};
    const send = () =>
      new Promise<void>((resolve) => {
        answer = resolve;
      });
    await begin(() => (
      <Form onSubmit={send} actions={<Button submit>Save</Button>}>
        <TextInput label="Name" name="name" />
      </Form>
    ));
    await userEvent.click(part("button"));
    expect(part("button").dataset.outcome).toBeUndefined();
    answer();
    await expect.poll(() => part("button").dataset.outcome).toBe("success");
  });

  test("follows the finger, and is seen until the press has been seen", async () => {
    await begin(() => <Button>Save</Button>);
    const button = part("button");
    const { left, top, width, height } = button.getBoundingClientRect();
    const at = (type: string) =>
      new PointerEvent(type, {
        bubbles: true,
        button: 0,
        clientX: left + width / 4,
        clientY: top + height / 2,
      });
    button.dispatchEvent(at("pointerdown"));
    expect(button.hasAttribute("data-pressing")).toBe(true);
    expect(Number(variable(button, "pointer-x"))).toBeCloseTo(0.25);
    void getComputedStyle(button).scale;
    button.dispatchEvent(at("pointerup"));
    expect(button.hasAttribute("data-pressing"), "right after a quick press").toBe(true);
    await settle();
    await expect.poll(() => button.hasAttribute("data-pressing")).toBe(false);
    expect(variable(button, "pointer-x")).toBe("");
  });
});

describe("how much may move", () => {
  const emulate = (value: string) =>
    (cdp() as unknown as { send(name: string, params: object): Promise<void> }).send(
      "Emulation.setEmulatedMedia",
      { features: [{ name: "prefers-reduced-motion", value }] },
    );

  test("whoever asks the system for less only sees things fade", async () => {
    await emulate("reduce");
    try {
      await begin((step) => (
        <Stack>
          {step === 1 && callout}
          <Card title="Ada">Below</Card>
        </Stack>
      ));
      expect(document.documentElement.dataset.motion).toBe("reduced");
      await next(1);
      const moved = running()
        .filter(({ effect }) => Number(effect?.getComputedTiming().duration) > 10)
        .flatMap(({ effect }) => (effect as KeyframeEffect).getKeyframes())
        .flatMap((frame) => Object.keys(frame))
        .filter((name) => !["offset", "computedOffset", "easing", "composite"].includes(name));
      expect(new Set(moved)).toEqual(new Set(["opacity"]));
      expect(part("card").hasAttribute("data-moving")).toBe(false);
    } finally {
      await emulate("no-preference");
    }
  });

  test("a project can switch it off, and on again", async () => {
    const { rerender } = await render(<LiveryProvider motion="none">{callout}</LiveryProvider>);
    expect(document.documentElement.dataset.motion).toBe("none");
    expect(running()).toHaveLength(0);
    await rerender(<LiveryProvider>{callout}</LiveryProvider>);
    expect(document.documentElement.dataset.motion).toBe("full");
  });

  test("everything can be brought to its end", async () => {
    await begin((step) => (
      <Stack>
        {step === 1 && callout}
        <Stat label="Load" value={step} reference="now" />
        <Button busy>Wait</Button>
        <Dialog title="Question" open={step === 1} onOpenChange={() => {}}>
          Words
        </Dialog>
      </Stack>
    ));
    await next(1);
    expect(running().length).toBeGreaterThan(0);
    await settle();
    expect(running()).toHaveLength(0);
    expect(document.querySelector("[data-entering], [data-moving], [data-changing]")).toBeNull();
    const endless = document.getAnimations().map(({ playState }) => playState);
    expect(endless).toContain("paused");
    expect(endless).not.toContain("running");
  });
});

function Site() {
  const [path, setPath] = useState("/machines");
  return (
    <LiveryProvider
      navigate={(href) => {
        history.replaceState(null, "", href);
        setPath(href);
      }}
    >
      {path === "/machines" ? (
        <Page header={<PageHeader title="Machines" />}>
          <NavList
            label="All"
            items={["ada", "bot"].map((id) => ({ id, label: id, href: `/machines/${id}` }))}
          />
        </Page>
      ) : (
        <Page header={<PageHeader title={path.replace("/machines/", "")} />}>
          <NavList label="Back" items={[{ id: "all", label: "All", href: "/machines" }]} />
        </Page>
      )}
    </LiveryProvider>
  );
}

describe("from page to page", () => {
  /** What is seen of a transition once it runs. It can be over before a click has come back. */
  const watch = () => {
    const runs: Promise<{ types: string[]; page: string; moved: (string | null)[] }>[] = [];
    const start = document.startViewTransition;
    vi.spyOn(document, "startViewTransition").mockImplementation((given) => {
      const run = start.call(document, given);
      const seen = run.ready.then(() => ({
        types: [...(run.types ?? [])],
        page: getComputedStyle(part("page")).viewTransitionClass,
        moved: document
          .getAnimations()
          .map(({ effect }) => (effect as KeyframeEffect).pseudoElement),
      }));
      runs.push(run.finished.then(() => seen));
      return run;
    });
    return runs;
  };

  test("the words of the link become the title, and go back into their row", async () => {
    const address = location.href;
    try {
      const runs = watch();
      await render(<Site />);
      await settle();
      runs.length = 0;
      for (const [link, title] of [
        ["bot", "bot"],
        ["All", "Machines"],
      ] as const) {
        await page.getByRole("link", { name: link }).click();
        await expect.poll(() => runs).toHaveLength(1);
        const seen = await runs.pop();
        expect(seen?.page).toBe("livery-page");
        expect(seen?.types).toEqual(["livery-turn"]);
        expect(seen?.moved).toContain("::view-transition-group(livery-title)");
        expect(part("page-header.title").textContent).toBe(title);
        expect(document.querySelector("[style*='view-transition-name']")).toBeNull();
      }
    } finally {
      history.replaceState(null, "", address);
    }
  });
});
