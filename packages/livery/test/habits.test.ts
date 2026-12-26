import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";

/**
 * What people and models write out of habit and what is wrong here, with the words of the message
 * that say what to write instead. That what is right compiles is in fixtures/habits.tsx.
 */
const mistakes: readonly (readonly [code: string, message: string])[] = [
  [`<Button onClick={() => {}}>Save</Button>`, 'Write<"`onPress`">'],
  [`<Button variant="ghost">Save</Button>`, "`emphasis` for how loud it is"],
  [`<Button size="small">Save</Button>`, "`density` of LiveryProvider"],
  [`<Button loading>Save</Button>`, "`busy`"],
  [`<Button type="submit">Save</Button>`, "`submit`, on the button that sends the form"],
  [`<Button asChild><a href="/x">Go</a></Button>`, "`href` for a link"],
  [`<Button className="mt-4">Save</Button>`, "Stack, Inline and Grid the distances"],
  [`<Button style={{ marginTop: 4 }}>Save</Button>`, "Stack, Inline and Grid the distances"],
  [`<Button data-testid="save">Save</Button>`, "find things by role and name"],
  [`<Button aria-label="Save it">Save</Button>`, "the words that are seen are the name"],
  [`<Button id="save">Save</Button>`, "a Field connects its label"],
  [`<Button leftIcon="add">Save</Button>`, "`icon`"],
  [`<Button icon="server">Save</Button>`, "IconName"],
  [`<Button icon={<svg />}>Save</Button>`, "IconName"],
  [`<Link to="/x">Go</Link>`, "`href`"],
  [
    `<TextInput label="Name" onChange={(event: unknown) => event} />`,
    "gets the value and not the event",
  ],
  [`<TextInput label="Name" autoFocus />`, "a Dialog gives the focus to its first field"],
  [`<NumberInput label="Memory" suffix="GB" />`, "`unit`"],
  [`<Switch label="On" checked />`, "`value`"],
  [`<Select label="Kind" options={["a", "b"]} items={[]} />`, "each with an `id` and a `label`"],
  [`<Select label="Kind" items={[{ value: "a", label: "A" }]} />`, "SelectItem"],
  [
    `<Select label="Kind" items={[{ id: "http", label: "HTTP" }]} value="htpp" />`,
    'NoEntryHasTheId<"htpp">',
  ],
  [
    `<Tabs label="Views" items={[{ id: "log", label: "Log" }]} value="logs" />`,
    'NoEntryHasTheId<"logs">',
  ],
  [`<StatusBadge status="success">Up</StatusBadge>`, "its words in a prop, such as `label`"],
  [
    `<StatusBadge status="up" label="Up" />`,
    `"danger" | "info" | "neutral" | "success" | "warning"`,
  ],
  [`<Stack gap={4}>x</Stack>`, `"close" | "none" | "normal" | "section" | "tight" | "wide"`],
  [`<Card>text</Card>`, "Property 'title' is missing"],
  [
    `<Menu trigger={null} items={[{ id: "a", label: "A", onClick: () => {} }]} />`,
    "'onClick' does not exist",
  ],
  [`<Dialog title="A" isOpen>x</Dialog>`, "`open`"],
  [`<Dialog title="A" onClose={() => {}}>x</Dialog>`, "`onOpenChange`"],
  [`<Table label="A" data={[]} rows={[]} columns={[]} />`, "`rows` of a Table"],
  [
    `<ConfirmDialog title="Delete it?" description="It is gone." action="Delete" />`,
    "Property 'onConfirm' is missing",
  ],
  [
    `<FilterBar label="Filter" search="" onSearchChange={() => {}} />`,
    "Property 'searchLabel' is missing",
  ],
  [
    `<NumberInput label="Port" clearable onValueChange={(value: number) => value} />`,
    "'null' is not assignable to type 'number'",
  ],
  [`<Button whatever>Save</Button>`, "'IntrinsicAttributes & ButtonProps'"],
];

const root = join(import.meta.dirname, "..");
let folder: string;

/** The messages for each line of the code, without the name of the file. */
let messages: ReadonlyMap<number, string>;

beforeAll(() => {
  const names = new Set(mistakes.flatMap(([code]) => code.match(/(?<=<)[A-Z]\w+/g) ?? []));
  folder = mkdtempSync(join(tmpdir(), "habits-"));
  // For the types of React.
  symlinkSync(join(root, "node_modules"), join(folder, "node_modules"), "junction");
  const lines = mistakes.map(([code], index) => `export const line${index + 1} = ${code};`);
  // On the last line, so that the lines are counted from the first mistake.
  const imports = `import { ${[...names].join(", ")} } from "@openlinkos/livery";`;
  writeFileSync(join(folder, "wrong.tsx"), [...lines, imports, ""].join("\n"));
  writeFileSync(join(folder, "package.json"), `{ "type": "module" }`);
  const config = {
    extends: join(root, "../../tsconfig.base.json"),
    compilerOptions: {
      noEmit: true,
      composite: false,
      incremental: false,
      jsx: "react-jsx",
      paths: { "@openlinkos/livery": [join(root, "dist/index.d.ts")] },
    },
    include: ["wrong.tsx"],
  };
  writeFileSync(join(folder, "tsconfig.json"), JSON.stringify(config));
  let output = "";
  try {
    execFileSync(join(root, "../../node_modules/.bin/tsc"), ["-p", folder, "--pretty", "false"], {
      encoding: "utf8",
    });
  } catch (error) {
    output = (error as { stdout: string }).stdout;
  }
  const found = new Map<number, string>();
  let line = 0;
  for (const text of output.split("\n")) {
    const [, number, message] = /wrong\.tsx\((\d+),\d+\): (.*)/.exec(text) ?? [];
    if (number) line = Number(number);
    found.set(line, `${found.get(line) ?? ""}${message ?? text}\n`);
  }
  messages = found;
}, 60_000);
afterAll(() => rmSync(folder, { recursive: true, force: true }));

test.each(mistakes.map(([code, message], index) => ({ code, message, line: index + 1 })))(
  "$code",
  ({ message, line }) => {
    expect(messages.get(line), "the message").toContain(message);
  },
);

test("no message shows the inside of the specification", () => {
  for (const message of messages.values()) {
    expect(message).not.toMatch(/readonly description: "|FieldsOf</);
    expect(message.length, message.slice(0, 200)).toBeLessThan(900);
  }
});
