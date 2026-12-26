import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const command = resolve("cli/bin/livery.js");
let project: string;
const write = (path: string, text: string) => {
  mkdirSync(dirname(join(project, path)), { recursive: true });
  writeFileSync(join(project, path), text);
};
const livery = (...words: string[]) => {
  const { status, stdout, stderr } = spawnSync("node", [command, ...words], {
    cwd: project,
    encoding: "utf8",
  });
  return { status, said: stdout + stderr };
};
type Count = { what: string; found: { path: string; line: number; words: string }[] };
const check = () => {
  const { said } = livery("check", "--json");
  return Object.fromEntries(
    (JSON.parse(said) as Count[]).map((one) => [
      one.what,
      one.found.map((place) => `${place.path}:${place.line} ${place.words}`),
    ]),
  );
};

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "livery-"));
  write("package.json", "{}");
  write("src/app.tsx", "export const App = () => null;\n");
});
afterEach(() => rmSync(project, { recursive: true }));

describe("livery add", () => {
  it("copies a style without its example, writes livery.json and names the packages", () => {
    const { status, said } = livery("add", "ledger");
    expect(status).toBe(0);
    expect(said).toMatch(/@base-ui\/react@\d+\.\d+\.\d+/);
    expect(said).toMatch(/@types\/d3-scale@\d+\.\d+\.\d+/);
    expect(said).toContain("react ^19.0.0");
    expect(JSON.parse(readFileSync(join(project, "livery.json"), "utf8"))).toMatchObject({
      style: "ledger",
      spec: 1,
      path: "src/ledger",
      source: ["src"],
      replaces: [],
    });
    const copied = execFileSync("ls", [join(project, "src/ledger")], { encoding: "utf8" }).split(
      "\n",
    );
    expect(copied).toEqual(
      expect.arrayContaining([
        "RULES.md",
        "RATIONALE.md",
        "components",
        "recipes",
        "style.css",
        "values",
      ]),
    );
    expect(copied).not.toContain("example");
    // It is not copied, and an agent that wants to see whole pages has to find it.
    const shown = /^ +(\/.*example)$/m.exec(said)?.[1] ?? "";
    expect(readdirSync(shown)).toContain("app.tsx");
    expect(livery("add", "ledger").said).toContain("exists");
  });

  it("names what only the old style has, and the names that both styles use", () => {
    livery("add", "ledger");
    write(
      "package.json",
      JSON.stringify({ dependencies: { "lucide-react": "1.0.0", cmdk: "1.1.1" } }),
    );
    write("src/page.css", ".note { color: var(--text-2); background: var(--well); }\n");
    const { said } = livery("add", "docket");
    expect(said).toContain("src/page.css:1  --text-2");
    expect(said).not.toContain("src/page.css:1  --well");
    const record = JSON.parse(readFileSync(join(project, "livery.json"), "utf8"));
    expect(record).toMatchObject({ style: "docket", path: "src/docket", old: "src/ledger" });
    expect(record.replaces).toEqual(
      expect.arrayContaining(["ledger/", "ledger-", "--well", '"lucide-react"']),
    );
    expect(record.replaces).not.toContain("--text-2");
    expect(record.replaces).not.toContain('"cmdk"');
    const counts = check();
    expect(counts["folders of the old style"]).toEqual(["src/ledger:1 it is still there"]);
    // What is in the folder of the old style is not counted line by line.
    expect(counts["left of the old style"]).toEqual([
      "src/page.css:1 --well",
      'package.json:1 "lucide-react"',
    ]);
    rmSync(join(project, "src/ledger"), { recursive: true });
    write("package.json", "{}");
    write("src/page.css", ".note { color: var(--text-2); }\n");
    expect(livery("check").status).toBe(0);
  });

  it("works from a clone in which nothing was installed or built", () => {
    const clone = mkdtempSync(join(tmpdir(), "livery-clone-"));
    for (const path of ["cli/bin", "cli/src", "cli/package.json", "spec", "styles/ledger"])
      cpSync(resolve(path), join(clone, path), {
        recursive: true,
        filter: (from) => !from.includes("node_modules"),
      });
    const { status, stdout, stderr } = spawnSync(
      "node",
      [join(clone, "cli/bin/livery.js"), "add", "ledger"],
      { cwd: project, encoding: "utf8" },
    );
    rmSync(clone, { recursive: true });
    expect(stderr).toBe("");
    expect(status).toBe(0);
    expect(stdout).toContain("src/ledger/RULES.md");
  });

  it("names the styles there are when it does not know one", () => {
    const { status, said } = livery("add", "nothing");
    expect(status).toBe(2);
    expect(said).toContain("ledger");
  });
});

describe("livery changes", () => {
  it("shows what a project has changed in its copy of the style", () => {
    livery("add", "ledger");
    expect(livery("changes").said).toContain("is as Ledger");
    const path = "src/ledger/components/kbd.tsx";
    const old = readFileSync(join(project, path), "utf8");
    write(path, old.replace("<kbd ", '<kbd data-loud="" '));
    write("src/ledger/components/stamp.tsx", "export const Stamp = () => null;\n");
    rmSync(join(project, "src/ledger/components/mark.tsx"));
    const { status, said } = livery("changes");
    expect(status).toBe(0);
    expect(said).toContain("3 files are different");
    expect(said).toMatch(/removed +components\/mark\.tsx/);
    expect(said).toMatch(/added +components\/stamp\.tsx/);
    expect(said).toContain('+    <kbd data-loud="" ');
  });
});

describe("livery read", () => {
  it("prints a document of the specification, and names them all", () => {
    expect(livery("read").said.split("\n")).toEqual(
      expect.arrayContaining(["checks", "readme", "replace", "use", "vocabulary"]),
    );
    expect(livery("read", "replace").said).toMatch(/^# Replace the style of a project/);
    expect(livery("read", "nothing").status).toBe(2);
  });
});

describe("livery check", () => {
  it("finds nothing in a project that only uses the style", () => {
    livery("add", "ledger");
    write(
      "src/page.css",
      ".chart-note { color: var(--text-3); font-size: var(--size-note); transition: color var(--time-touch) ease; border-radius: 50%; }\n",
    );
    write(
      "src/page.tsx",
      'export const Page = () => <p className="ledger-digits chart-note"><a href="#ledger-page">#12 of 40</a></p>;\n',
    );
    expect(livery("check").status).toBe(0);
  });

  it("says when a value with an old name is one of the project's own", () => {
    livery("add", "ledger");
    const record = JSON.parse(readFileSync(join(project, "livery.json"), "utf8"));
    write("livery.json", JSON.stringify({ ...record, replaces: ["--stop"] }));
    write("src/page.css", ".stop {\n  --stop: 1;\n}\n");
    expect(check()["left of the old style"]).toEqual([
      "src/page.css:2 --stop, which the project declares itself: give it another name",
    ]);
  });

  it("counts what is left of the old style, raw values and names that do not exist", () => {
    livery("add", "ledger");
    const record = JSON.parse(readFileSync(join(project, "livery.json"), "utf8"));
    write("livery.json", JSON.stringify({ ...record, replaces: ["old-ui/", "bg-slate-"] }));
    write(
      "src/page.tsx",
      'import { Card } from "./old-ui/card";\n// old-ui/ in a comment is not counted\nexport const Page = () => <Card className="bg-slate-50 ledger-crad" style={{ color: "#ff8800" }} />;\n',
    );
    write(
      "src/page.css",
      ".note {\n  color: rgb(20 20 20);\n  font-size: 13px;\n  margin: 4px;\n  background: var(--grund);\n}\n",
    );
    const counts = check();
    expect(counts["left of the old style"]).toEqual([
      "src/page.tsx:1 old-ui/",
      "src/page.tsx:3 bg-slate-",
    ]);
    expect(counts["values that are not from the style"]).toEqual(
      expect.arrayContaining(["src/page.tsx:3 #ff8800", "src/page.css:3 font-size: 13px"]),
    );
    expect(counts["values that are not from the style"]).toHaveLength(3);
    expect(counts["class names that the style does not have"]).toEqual([
      "src/page.tsx:3 ledger-crad",
    ]);
    expect(counts["values that nothing declares"]).toEqual(["src/page.css:5 --grund"]);
    expect(livery("check").status).toBe(1);
  });
});

describe("livery inventory and compare", () => {
  const page = (body: string) =>
    `data:text/html,${encodeURIComponent(`<!doctype html><title>Page</title>${body}`)}`;
  const old =
    "<h1>Orders</h1><a href=\"https://example.org/orders/1\">First</a><button onclick=\"document.body.insertAdjacentHTML('beforeend', '<label>Name <input></label>')\">Add order</button><button>Export</button>";

  it("counts a page with the form that a button opens, and names what a change has lost", () => {
    // The command looks for playwright where the project is, so the pages are counted from this repository.
    const run = (...words: string[]) =>
      spawnSync("node", [command, ...words], { encoding: "utf8" });
    write(
      "before.pages.json",
      JSON.stringify([{ name: "orders", url: page(old), press: ["Add order"] }]),
    );
    write(
      "after.pages.json",
      JSON.stringify([
        {
          name: "orders",
          url: page(old.replace("<button>Export</button>", "")),
          press: ["Add order"],
        },
      ]),
    );
    write(
      "src/page.tsx",
      "export const Page = () => <Button onClick={() => remove(order.id)} onHover={highlight} />;\n",
    );
    write(
      "after/page.tsx",
      "export const Page = () => <Menu entries={[{ label: 'Remove', onChoose: () => remove(order.id) }]} />;\n",
    );
    const [before, after] = [join(project, "before.json"), join(project, "after.json")];
    run(
      "inventory",
      "--pages",
      join(project, "before.pages.json"),
      "--source",
      "example/none",
      "--out",
      before,
    );
    run(
      "inventory",
      "--pages",
      join(project, "after.pages.json"),
      "--source",
      "example/none",
      "--out",
      after,
    );
    expect(JSON.parse(readFileSync(before, "utf8")).pages.orders).toEqual({
      headings: ["Orders"],
      links: ["First → /orders/1"],
      fields: ["Name"],
      buttons: ["Add order", "Export"],
      texts: ["Orders", "First", "Add order", "Export", "Name"],
    });
    const { status, stdout } = run("compare", before, after);
    expect(status).toBe(1);
    expect(stdout).toBe(
      "buttons: 1\n  Export\n      was on: orders\n\n1 are not where they were. 0 of them are on another page now, of 0 only the words are there, and 1 are nowhere.\n",
    );
  });

  it("takes every kind of step, says which page it could not reach, and goes on with the others", () => {
    const many =
      "<h1>Orders</h1><button role=\"tab\" onclick=\"document.body.insertAdjacentHTML('beforeend', '<label>Reason <input></label>')\">History</button><script>addEventListener('keydown', (event) => { if (event.key === 'F2') document.body.insertAdjacentHTML('beforeend', '<h2>' + document.querySelector('input').value + '</h2>') })</script>";
    write(
      "pages.json",
      JSON.stringify([
        { name: "no such button", url: page(many), press: ["Print"] },
        {
          name: "history",
          url: page(many),
          press: ["History", { fill: "Reason", with: "Broken seal" }, { key: "F2" }],
        },
      ]),
    );
    const out = join(project, "counted.json");
    const { status, stderr } = spawnSync(
      "node",
      [
        command,
        "inventory",
        "--pages",
        join(project, "pages.json"),
        "--source",
        "example/none",
        "--out",
        out,
        "--pictures",
        join(project, "pictures"),
      ],
      { encoding: "utf8" },
    );
    expect(status).toBe(1);
    expect(stderr).toContain(
      'no such button, at 1440: nothing that can be pressed is named "Print"',
    );
    const counted = JSON.parse(readFileSync(out, "utf8"));
    expect(counted.pages["no such button"].headings).toEqual(["Orders"]);
    expect(counted.pages.history.headings).toEqual(["Orders", "Broken seal"]);
    expect(counted.phone.history.fields).toEqual(["Reason"]);
    expect(readdirSync(join(project, "pictures"))).toEqual(
      expect.arrayContaining(["history-1440-dark.png", "history-390-light.png"]),
    );
    expect(readdirSync(join(project, "pictures"))).toHaveLength(8);
  });

  it("presses the second of a name, opens a select, and leaves out a width where the state is not", () => {
    const two =
      "<button onclick=\"document.title='one'\">Edit</button><button onclick=\"document.body.insertAdjacentHTML('beforeend', '<h1>Second</h1>')\">Edit</button><div role=combobox aria-label=Lead tabindex=0 onclick=\"document.body.insertAdjacentHTML('beforeend', '<h1>Open</h1>')\">Nobody</div>";
    write(
      "pages.json",
      JSON.stringify([
        { name: "first", url: page(two), press: ["Edit"], only: 1440 },
        { name: "second", url: page(two), press: [{ press: "Edit", number: 2 }, "Lead"] },
      ]),
    );
    const out = join(project, "counted.json");
    const { status, stderr } = spawnSync(
      "node",
      [
        command,
        "inventory",
        "--pages",
        join(project, "pages.json"),
        "--source",
        "none",
        "--out",
        out,
      ],
      { encoding: "utf8" },
    );
    expect(status).toBe(0);
    const counted = JSON.parse(readFileSync(out, "utf8"));
    expect(counted.questions).toEqual([
      'first, at 1440: 2 things are named "Edit", and the first was pressed',
    ]);
    expect(stderr).toContain("See in a picture");
    expect(counted.pages.second.headings).toEqual(["Second", "Open"]);
    expect(counted.phone.first.buttons).toEqual([]);
  });

  it("names words that are cut off or lie on others, and not those that a menu covers", () => {
    const words =
      "<div style=\"width:90px;overflow:hidden;white-space:nowrap\">Insured for 1,022k</div><p style='position:absolute;top:60px;left:10px'>Late loans</p><p style='position:absolute;top:62px;left:14px'>Reports</p><p style='position:absolute;top:160px;left:10px'>Under a menu</p><div style='position:absolute;top:150px;left:0;padding:9px;background:white'>Export</div><div style='width:60px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>Cut with a sign</div><div style='position:absolute;top:220px;left:10px;width:200px;line-height:20px'><small>2026-029</small> <span>Humidity 63 % since the morning, and it goes on</span></div><div style='position:absolute;top:300px;left:10px'><button aria-label=Next style='position:absolute;left:0;width:44px;height:44px'></button><button aria-label=More style='position:absolute;left:26px;width:44px;height:44px'></button><button aria-label=Edit style='position:absolute;left:72px;width:44px;height:44px'></button></div>";
    write("pages.json", JSON.stringify([{ name: "words", url: page(words) }]));
    const out = join(project, "counted.json");
    const { status, stderr } = spawnSync(
      "node",
      [
        command,
        "inventory",
        "--pages",
        join(project, "pages.json"),
        "--source",
        "none",
        "--out",
        out,
      ],
      { encoding: "utf8" },
    );
    expect(status).toBe(0);
    expect(JSON.parse(readFileSync(out, "utf8")).faults).toEqual(
      [1440, 1280, 768, 390].flatMap((width) => [
        `words, at ${width}: "Insured for 1,022k" is cut at its side`,
        `words, at ${width}: "Late loans" lies on "Reports"`,
        `words, at ${width}: "More" lies on "Next"`,
      ]),
    );
    expect(stderr).toContain("Look at these places");
  });

  it("says where a thing is that has left its page, and which texts are on no page", () => {
    const count = (one: object) => ({
      links: [],
      fields: [],
      buttons: [],
      headings: [],
      texts: [],
      ...one,
    });
    const phone = {};
    write(
      "before.json",
      JSON.stringify({
        pages: {
          orders: count({
            links: ["First → /orders/1"],
            buttons: ["Export"],
            texts: ["Nothing is late", "Add an order"],
          }),
        },
        phone: { orders: count({ buttons: ["Export", "Filter"] }) },
        handlers: [],
        failed: [],
      }),
    );
    write(
      "after.json",
      JSON.stringify({
        pages: {
          orders: count({ texts: ["add an order"] }),
          "orders, more": count({ buttons: ["Export"], links: ["Order 1 → /orders/1"] }),
        },
        phone,
        handlers: [],
        failed: [],
      }),
    );
    expect(livery("compare", "before.json", "after.json").said).toBe(
      [
        "links: 1",
        "  First → /orders/1",
        "      was on: orders",
        "      is on: orders, more",
        "buttons: 2",
        "  Export",
        "      was on: orders",
        "      is on: orders, more",
        "  Filter",
        "      was on: orders, at 390",
        "texts: 1",
        "  Nothing is late",
        "",
        "4 are not where they were. 2 of them are on another page now, of 0 only the words are there, and 2 are nowhere.",
        "",
      ].join("\n"),
    );
  });

  it("takes a name with another number, or with something beside it, for the same thing", () => {
    const count = (one: object) => ({
      links: [],
      fields: [],
      buttons: [],
      headings: [],
      texts: [],
      ...one,
    });
    const inventory = (orders: object) =>
      JSON.stringify({ pages: { orders: count(orders) }, phone: {}, handlers: [], failed: [] });
    write(
      "before.json",
      inventory({
        links: ["Oak 12 days → /orders/1", "All → /orders?state=late"],
        buttons: ["Late 0", "Search ⌘K", "Remove", "Remove"],
        texts: ["Sent by post"],
      }),
    );
    write(
      "after.json",
      inventory({
        links: ["Oak → /orders/1", "All → /orders"],
        buttons: ["Late 2", "Search", "Remove all", "Remove"],
        texts: ["To the yard, sent by post"],
      }),
    );
    // A filter in the address is part of it.
    expect(livery("compare", "before.json", "after.json").said).toMatch(
      /^links: 1\n {2}All → \/orders\?state=late\n {6}was on: orders\n\n1 are/,
    );
  });

  it("finds a text that was put together or taken apart, and a heading that only names a group now", () => {
    const count = (one: object) => ({
      links: [],
      fields: [],
      buttons: [],
      headings: [],
      texts: [],
      ...one,
    });
    const inventory = (loan: object) =>
      JSON.stringify({ pages: { loan: count(loan) }, phone: {}, handlers: [], failed: [] });
    write(
      "before.json",
      inventory({
        headings: ["Who borrows"],
        texts: ["Hughes and Son", "To Skerrow, by lorry", "Due on 4 Oct", "Late again"],
      }),
    );
    write(
      "after.json",
      inventory({
        texts: [
          "Who borrows",
          "1904-16, Hughes and Son, 1865",
          "To Skerrow",
          "by lorry",
          "Plate again",
        ],
      }),
    );
    expect(livery("compare", "before.json", "after.json").said).toBe(
      [
        "headings: 1",
        "  Who borrows",
        "      was on: loan",
        "      only its words are on: loan",
        "texts: 1",
        "  Late again",
        "",
        "2 are not where they were. 0 of them are on another page now, of 1 only the words are there, and 1 are nowhere.",
        "",
      ].join("\n"),
    );
  });

  it("does not take a calculation for a handler, nor one that stands above its button for lost", () => {
    write(
      "src/page.tsx",
      "export const Page = () => <Button onClick={() => remove(Math.max(0, order.id))} />;\n",
    );
    write(
      "after/page.tsx",
      "export function Page() {\n  const answer = () => {\n    remove(order.id);\n  };\n  return <Button onClick={answer} />;\n}\n",
    );
    livery("inventory", "--source", "src", "--out", "before.json");
    livery("inventory", "--source", "after", "--out", "after.json");
    expect(JSON.parse(readFileSync(join(project, "before.json"), "utf8")).handlers).toEqual([
      "remove",
    ]);
    expect(livery("compare", "before.json", "after.json").said).toBe("Nothing is lost.\n");
  });

  it("follows a handler to its new name for a press", () => {
    write(
      "src/page.tsx",
      "export const Page = () => <Button onClick={() => remove(order.id)} onHover={highlight} />;\n",
    );
    write(
      "after/page.tsx",
      "export const Page = () => <Menu entries={[{ label: 'Remove', onChoose: () => remove(order.id) }]} />;\n",
    );
    livery("inventory", "--source", "src", "--out", "before.json");
    livery("inventory", "--source", "after", "--out", "after.json");
    expect(JSON.parse(readFileSync(join(project, "before.json"), "utf8")).handlers).toEqual([
      "highlight",
      "remove",
    ]);
    expect(livery("compare", "before.json", "after.json").said).toBe(
      "handlers: 1\n  highlight\n\n1 are not where they were. 0 of them are on another page now, of 0 only the words are there, and 1 are nowhere.\n",
    );
  });
});
