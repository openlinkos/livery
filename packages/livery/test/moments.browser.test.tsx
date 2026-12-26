import "@openlinkos/livery/base.css";
import { DateTimeInput, LiveryProvider, Time } from "@openlinkos/livery";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

// What depends on the time zone of the provider, which the suite does not know about.

const zone = "America/Chicago";
const pieces = () => [...document.querySelectorAll<HTMLElement>('[role="spinbutton"]')];
const piece = (name: string) => {
  const found = pieces().find((one) => one.getAttribute("aria-label")?.startsWith(name));
  if (!found) throw new Error(`no piece ${name}`);
  return found;
};

async function show(value: string | null, type: "moment" | "day" = "moment") {
  const given = vi.fn();
  await render(
    <LiveryProvider locale="en" timeZone={zone}>
      <DateTimeInput
        label="From"
        type={type}
        defaultValue={value}
        clearable
        onValueChange={given}
      />
    </LiveryProvider>,
  );
  return given;
}

afterEach(() => vi.restoreAllMocks());

test("in the night when an hour comes twice, a value in the second one stays in it", async () => {
  // At two o’clock the clocks went back to one. 07:30Z is half past one for the second time.
  const given = await show("2026-11-01T07:30:00Z");
  piece("minute").focus();
  await userEvent.keyboard("{ArrowUp}");
  expect(given).toHaveBeenLastCalledWith("2026-11-01T07:31:00Z");
});

test("whoever types such a time gets the first of the two", async () => {
  const given = await show("2026-11-02T07:30:00Z");
  piece("day").focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(given).toHaveBeenLastCalledWith("2026-11-01T06:30:00Z");
});

test("a moment without a time zone is one in the zone of the provider", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  await render(
    <LiveryProvider locale="en" timeZone={zone}>
      <Time at="2026-05-05T10:20" format="exact" />
    </LiveryProvider>,
  );
  const time = document.querySelector('[data-livery="time"]');
  expect(time?.textContent).toContain("10:20");
});

test.each([
  ["a moment", "2026-03-01T08:00:00Z", "2026-03-01T08:00:00Z"],
  ["a moment as people write it", " 2026-03-01 08:00 ", "2026-03-01T14:00:00Z"],
  ["a moment with seconds and an offset", "2026-03-01T08:00:30+01:00", "2026-03-01T07:00:00Z"],
  ["a day, which leaves the time", "2026-03-01", "2026-03-01T16:30:00Z"],
])("%s can be pasted", async (_, text, wanted) => {
  const given = await show("2026-02-10T16:30:00Z");
  expect(paste(text)).toBe(true);
  expect(given).toHaveBeenLastCalledWith(wanted);
});

test("a moment pasted into a day is the day that it has there", async () => {
  const given = await show(null, "day");
  expect(paste("2026-03-01T04:00:00Z")).toBe(true);
  expect(given).toHaveBeenLastCalledWith("2026-02-28");
});

test("what is no day is left to the browser", async () => {
  const given = await show(null);
  for (const text of ["tomorrow", "2026-02-30", "03/01/2026"]) expect(paste(text)).toBe(false);
  expect(given).not.toHaveBeenCalled();
});

/** Whether the field took it. */
function paste(text: string): boolean {
  const data = new DataTransfer();
  data.setData("text", text);
  const event = new ClipboardEvent("paste", {
    clipboardData: data,
    bubbles: true,
    cancelable: true,
  });
  pieces()[0]?.dispatchEvent(event);
  return event.defaultPrevented;
}
