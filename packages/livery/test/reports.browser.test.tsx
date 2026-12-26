import "@openlinkos/livery/base.css";
import {
  Button,
  Card,
  DateTimeInput,
  Diff,
  Icon,
  LiveryProvider,
  NumberInput,
  PageHeader,
  QrCode,
  Shortcut,
  Stat,
  Tabs,
  Terminal,
  TextInput,
  Tree,
} from "@openlinkos/livery";
import { type ReactNode, useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

interface Report {
  /** The file that reports it. */
  readonly from: string;
  readonly mistake: string;
  readonly shows: ReactNode;
  readonly act?: () => Promise<void>;
  readonly says: string;
  /** The same without the mistake, about which nothing is said. */
  readonly right: ReactNode;
}

/** Keeps the value as a project does that wants to know when it is empty, and says so nowhere. */
function Limit({ clearable = false }: { clearable?: boolean }) {
  const [limit, setLimit] = useState<number | null>(null);
  return <NumberInput label="Limit" clearable={clearable} value={limit} onValueChange={setLimit} />;
}
const typeAndEmpty = async () => {
  const input = document.querySelector("input") as HTMLInputElement;
  await userEvent.type(input, "5");
  await userEvent.fill(input, "");
  await userEvent.tab();
};
const size = { columns: 40, rows: 5 };
/** How often a terminal has taken the size, or has said why not. */
let answers = 0;
const resized = (given?: typeof size) => (
  <Terminal
    label="Shell"
    fixedSize={given}
    readOnly
    output={async (write) => {
      await write(size);
      answers++;
    }}
  />
);
/** The code of a terminal is a file of its own, so it takes a while. */
const answered = async () => {
  await expect.poll(() => answers, { timeout: 10_000 }).toBe(1);
  answers = 0;
};
const press = () => userEvent.click(document.querySelector("button") as HTMLElement);
const save = <Button submit>Save</Button>;

const reports: readonly Report[] = [
  {
    from: "components/terminal/Terminal.tsx",
    mistake: "a size for a terminal that has its own",
    shows: resized(),
    act: answered,
    says: "`write` takes a size only in a `Terminal` with `fixedSize`.",
    right: resized(size),
  },
  {
    from: "components/terminal/settings.ts",
    mistake: "letters for terminals that nobody can read",
    shows: (
      <LiveryProvider terminal={{ textSize: 6 }}>
        <Terminal label="Shell" readOnly output={() => {}} />
      </LiveryProvider>
    ),
    says: "The textSize of terminals goes from 10 to 24 pixels. 6 is not in it.",
    right: (
      <LiveryProvider terminal={{ textSize: 10 }}>
        <Terminal label="Shell" readOnly output={() => {}} />
      </LiveryProvider>
    ),
  },
  {
    from: "dates/moments.ts",
    mistake: "a moment without a time zone",
    shows: <DateTimeInput label="From" value="2026-05-05T10:20" />,
    says: "“2026-05-05T10:20” does not say in which time zone it is, and is read in ",
    right: <DateTimeInput label="From" value="2026-05-05T10:20:00Z" />,
  },
  {
    from: "dates/moments.ts",
    mistake: "a moment that cannot be read",
    shows: <DateTimeInput label="From" value="the fifth of May" />,
    says: "“the fifth of May” is no moment that can be read",
    right: <DateTimeInput label="From" value={null} />,
  },
  {
    from: "dates/moments.ts",
    mistake: "a moment that is not written as in ISO 8601",
    shows: <DateTimeInput label="From" value="05/05/2026 10:20" />,
    says: "“05/05/2026 10:20” is not written as in ISO 8601",
    right: <DateTimeInput label="From" value="2026-05-05T10:20:00+02:00" />,
  },
  {
    from: "foundation/outside-layers.ts",
    mistake: "rules outside every layer",
    shows: (
      <>
        <style>{"* { margin: 0; padding: 0 } a { color: navy }"}</style>
        {save}
      </>
    ),
    says: "`padding-left` of <div>, <p>, <h2>, <ul>, <a>, <button>, <input>; `color` of <a>.",
    // In the layer for it, the same rules are where they belong.
    right: (
      <>
        <style>{"@layer livery.legacy { * { margin: 0; padding: 0 } a { color: navy } }"}</style>
        {save}
      </>
    ),
  },
  {
    from: "foundation/press.tsx",
    mistake: "a button with `submit` and no form",
    shows: save,
    act: press,
    says: "The button “Save” has `submit` and there is no form that it could send",
    right: <form onSubmit={(event) => event.preventDefault()}>{save}</form>,
  },
  {
    from: "foundation/emptied.ts",
    mistake: "a number that can be missing without `clearable`",
    shows: <Limit />,
    act: typeAndEmpty,
    says: "Write `clearable`",
    right: <Limit clearable />,
  },
  {
    from: "foundation/field-context.ts",
    mistake: "a control without a name",
    shows: <TextInput />,
    says: "TextInput has no name",
    right: <TextInput label="Name" />,
  },
  {
    from: "foundation/figures.ts",
    mistake: "a sign as the unit of money",
    shows: <Stat label="Cost" value={12} measure="money" unit="€" reference="this month" />,
    says: "code of the currency",
    right: <Stat label="Cost" value={12} measure="money" unit="EUR" reference="this month" />,
  },
  {
    from: "foundation/keys.ts",
    mistake: "a key that no keyboard has",
    shows: <Shortcut keys="mod+foo" />,
    says: "is not the name of a key",
    right: <Shortcut keys="mod+k" />,
  },
  {
    from: "components/icon/Icon.tsx",
    mistake: "an icon under the name that other sets have",
    shows: <Icon name={"trash" as "delete"} />,
    says: "There is no icon “trash”. Write “delete”",
    right: <Icon name="delete" />,
  },
  {
    from: "components/tabs/Tabs.tsx",
    mistake: "an address in one tab only",
    shows: (
      <Tabs
        label="Views"
        items={[
          { id: "a", label: "Overview", href: "/a" },
          { id: "b", label: "Log" },
        ]}
      />
    ),
    says: "Give one to every entry or to none",
    right: (
      <Tabs
        label="Views"
        items={[
          { id: "a", label: "Overview", href: "/a" },
          { id: "b", label: "Log", href: "/b" },
        ]}
      />
    ),
  },
  {
    from: "components/card/Card.tsx",
    mistake: "a status without words",
    shows: (
      <Card title="api-1" status="danger">
        Down
      </Card>
    ),
    says: "Card has a `status` without a `statusLabel`",
    right: (
      <Card title="api-1" status="danger" statusLabel="Down">
        Down
      </Card>
    ),
  },
  {
    from: "components/diff/Diff.tsx",
    mistake: "a patch of two files",
    shows: <Diff patch={["one", "two"].map((name) => `--- ${name}\n+++ ${name}\n`).join("")} />,
    says: "The `patch` of a Diff cannot be read: line 3 begins another file.",
    right: <Diff patch={"--- one\n+++ one\n@@ -1 +1 @@\n-1\n+2\n"} />,
  },
  {
    from: "components/page-header/PageHeader.tsx",
    mistake: "a status without words",
    shows: <PageHeader title="api-1" status="danger" />,
    says: "PageHeader has a `status` without a `statusLabel`",
    right: <PageHeader title="api-1" status="danger" statusLabel="Down" />,
  },
  {
    from: "components/qr-code/QrCode.tsx",
    mistake: "a text that is too long",
    shows: <QrCode label="Sign in" value={"a".repeat(3000)} />,
    says: "too long",
    right: <QrCode label="Sign in" value="https://example.com" />,
  },
  {
    from: "components/tree/Tree.tsx",
    mistake: "a status without words",
    shows: <Tree label="Machines" items={[{ id: "a", label: "api-1", status: "info" }]} />,
    says: "An entry of a Tree has a `status` without a `statusLabel`.",
    right: (
      <Tree
        label="Machines"
        items={[{ id: "a", label: "api-1", status: "info", statusLabel: "Terminal open" }]}
      />
    ),
  },
];
/** These have tests of their own. */
const elsewhere = ["components/toasts/Toasts.tsx", "components/terminal/dress.ts"];

afterEach(() => vi.restoreAllMocks());

const told = async (shows: ReactNode, act?: () => Promise<void>) => {
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  await render(<LiveryProvider>{shows}</LiveryProvider>);
  await act?.();
  return said.mock.calls.map(([text]) => String(text)).join("\n");
};

test.each(reports)("$from: $mistake", async ({ shows, act, says, right }) => {
  expect(await told(shows, act)).toContain(says);
  vi.restoreAllMocks();
  document.body.replaceChildren();
  expect(await told(right, act), "without the mistake").toBe("");
});

test("every report has a test", () => {
  const sources = import.meta.glob<string>("../src/**/*.{ts,tsx}", {
    query: "?raw",
    import: "default",
    eager: true,
  });
  const reporting = Object.entries(sources)
    .filter(([path, code]) => /(?<!function )\breport\(/.test(code) && !path.endsWith("/report.ts"))
    .map(([path]) => path.replace("../src/", ""));
  const tested = new Set([...reports.map(({ from }) => from), ...elsewhere]);
  expect(reporting.sort()).toEqual([...tested].sort());
});
