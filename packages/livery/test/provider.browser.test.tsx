import "@openlinkos/livery/base.css";
import {
  Button,
  Icon,
  Link,
  LiveryProvider,
  type LiveryProviderProps,
  type LiveryStyle,
  Tabs,
  TextInput,
  Time,
  Timeline,
} from "@openlinkos/livery";
import { iconNames } from "@openlinkos/livery-spec";
import { useRef } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { useTokens } from "../dist/foundation/index.js";

const root = document.documentElement;
afterEach(() => {
  for (const name of ["data-mode", "data-density", "lang", "dir"]) root.removeAttribute(name);
});

const style: LiveryStyle = {
  name: "sample",
  icons: {
    source: "Straight lines",
    licence: "None needed",
    grid: 10,
    draw: "fill",
    glyphs: Object.fromEntries(
      iconNames.map((name) => [name, ["M1 1L9 9"]]),
    ) as unknown as LiveryStyle["icons"]["glyphs"],
  },
  structure: {
    Button: {
      root: ({ icon, label }) => (
        <span data-sample="row">
          {label}
          {icon}
        </span>
      ),
    },
  },
};

const show = (props: Omit<LiveryProviderProps, "children">, children = <span>Page</span>) =>
  render(<LiveryProvider {...props}>{children}</LiveryProvider>);

const roles = ["size.row"] as const;
function RowHeight() {
  const element = useRef<HTMLSpanElement>(null);
  return <span ref={element}>{useTokens(element, roles)?.["size.row"]}</span>;
}

test("what is not drawn with CSS follows a style that comes while the page is open", async () => {
  const sheet = document.createElement("style");
  sheet.textContent = "@layer livery.style { :root { --lv-size-row: 99px } }";
  const { rerender } = await show({}, <RowHeight />);
  await expect.element(page.getByText(/rem|px/)).not.toHaveTextContent("99px");
  document.head.append(sheet);
  await rerender(
    <LiveryProvider style={style}>
      <RowHeight />
    </LiveryProvider>,
  );
  await expect.element(page.getByText("99px")).toBeInTheDocument();
  sheet.remove();
});

test("mode, density and language are set on the document", async () => {
  const { rerender } = await show({ mode: "dark", density: "compact", locale: "ar" });
  expect({ ...root.dataset }).toEqual({ mode: "dark", density: "compact", motion: "full" });
  expect(root.lang).toBe("ar");
  expect(root.dir).toBe("rtl");
  await rerender(
    <LiveryProvider mode="system" locale="zh-CN">
      Page
    </LiveryProvider>,
  );
  expect(root.dataset.mode).toBeUndefined();
  expect(root.lang).toBe("zh-CN");
  expect(root.dir).toBe("ltr");
});

test("what is left out leaves the document as it is", async () => {
  root.dataset.mode = "dark";
  root.lang = "de";
  await show({});
  expect(root.dataset.mode).toBe("dark");
  expect(root.lang).toBe("de");
  expect(root.dir).toBe("");
});

test("the direction is that of the language, unless another one is given", async () => {
  const { rerender } = await show({ locale: "en", direction: "rtl" });
  expect(root.dir).toBe("rtl");
  await rerender(
    <LiveryProvider locale="ar" direction="ltr">
      Page
    </LiveryProvider>,
  );
  expect(root.dir).toBe("ltr");
  await rerender(<LiveryProvider locale="ar">Page</LiveryProvider>);
  expect(root.dir).toBe("rtl");
  // Without a language it is given as well.
  await rerender(<LiveryProvider direction="ltr">Page</LiveryProvider>);
  expect(root.dir).toBe("ltr");
});

test("with a direction of its own the page turns, and so do the arrow keys", async () => {
  await show(
    { locale: "en", direction: "rtl" },
    <>
      <Icon name="forward" label="Forward" />
      <Tabs
        label="Machine"
        items={[
          { id: "load", label: "Load", children: "12 %" },
          { id: "log", label: "Log", children: "No lines" },
        ]}
      />
    </>,
  );
  expect(getComputedStyle(page.getByRole("img").element()).scale).toBe("-1 1");
  await userEvent.click(page.getByRole("tab", { name: "Load" }));
  await userEvent.keyboard("{ArrowLeft}");
  expect(document.activeElement?.textContent).toBe("Log");
});

test("a moment that counts as now stands still, for everything that asks what time it is", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"] });
  try {
    await show(
      { locale: "en", now: "2026-03-01T08:00:00Z", timeZone: "UTC" },
      <>
        <Time at="2026-03-01T07:59:30Z" />
        <Timeline items={[{ id: "1", label: "Restarted", at: "2026-02-28T23:00:00Z" }]} />
      </>,
    );
    const words = () => [...document.querySelectorAll("time")].map((time) => time.textContent);
    expect(words()).toEqual(["30 seconds ago", "Yesterday", expect.stringMatching(/^11:00.PM$/)]);
    vi.advanceTimersByTime(3_600_000);
    expect(words()[0]).toBe("30 seconds ago");
  } finally {
    vi.useRealTimers();
  }
});

test("moments are written in the time zone that is given", async () => {
  const moment = <Time at="2026-03-01T23:30:00Z" format="exact" />;
  const { rerender } = await show({ locale: "en", timeZone: "Asia/Shanghai" }, moment);
  const text = () => document.querySelector("time")?.textContent;
  expect(text()).toMatch(/^Mar 2, 2026, 7:30.AM$/);
  await rerender(
    <LiveryProvider locale="en" timeZone="America/New_York">
      {moment}
    </LiveryProvider>,
  );
  expect(text()).toMatch(/^Mar 1, 2026, 6:30.PM$/);
});

test("components speak the language of the interface, or the words of the project", async () => {
  const link = (
    <Link href="https://example.com" external>
      Docs
    </Link>
  );
  const { unmount } = await show({ locale: "zh-TW" }, link);
  await expect.element(page.getByRole("link")).toHaveAccessibleName(/^Docs.*新/);
  await unmount();
  await show({ locale: "de", messages: { "Link.newTab": "(neuer Tab)" } }, link);
  await expect.element(page.getByRole("link")).toHaveAccessibleName("Docs (neuer Tab)");
});

test("a style brings its icons and arranges parts, and the button still works", async () => {
  const onPress = vi.fn();
  await show(
    { style },
    <Button icon="add" onPress={onPress}>
      Add
    </Button>,
  );
  const button = page.getByRole("button", { name: "Add" });
  await userEvent.click(button);
  expect(onPress).toHaveBeenCalledOnce();
  const row = button.element().firstElementChild;
  expect(row?.getAttribute("data-sample")).toBe("row");
  expect([...(row?.children ?? [])].map((part) => part.getAttribute("data-livery"))).toEqual([
    "button.label",
    "button.icon",
  ]);
  const drawing = button.element().querySelector("svg");
  expect(drawing?.getAttribute("viewBox")).toBe("0 0 10 10");
  expect(drawing?.querySelector("path")?.getAttribute("fill")).toBe("currentColor");
});

test("plain clicks within the product go to the router, everything else to the browser", async () => {
  const navigate = vi.fn();
  const onPress = vi.fn();
  // The browser must not follow the links that the router leaves alone.
  const stop = vi.fn((event: Event) => event.preventDefault());
  window.addEventListener("click", stop);
  await show(
    { navigate },
    <>
      <Link href="/machines">Machines</Link>
      <Button href="/new" onPress={onPress}>
        New machine
      </Button>
      <Link href="https://example.com/">Elsewhere</Link>
      <Link href="/report" external>
        Report
      </Link>
      <Link href="#top">Top</Link>
    </>,
  );
  await page.getByText("Machines").click();
  await page.getByText("New machine").click();
  expect(navigate.mock.calls).toEqual([["/machines"], ["/new"]]);
  expect(onPress).toHaveBeenCalledOnce();
  for (const name of ["Elsewhere", "Report", "Top"])
    await page.getByRole("link", { name, exact: false }).click();
  await page.getByText("Machines").click({ modifiers: ["ControlOrMeta"] });
  expect(navigate).toHaveBeenCalledTimes(2);
  window.removeEventListener("click", stop);
});

test("icons that point along the text turn around with it", async () => {
  await show({ locale: "ar" }, <Icon name="forward" label="Forward" />);
  const { scale } = getComputedStyle(page.getByRole("img").element());
  expect(scale).toBe("-1 1");
});

test("a control without a name is reported while developing", async () => {
  const report = vi.spyOn(console, "error").mockImplementation(() => undefined);
  await show({}, <TextInput />);
  expect(report).toHaveBeenCalledWith(expect.stringContaining("TextInput has no name"));
  report.mockRestore();
});
