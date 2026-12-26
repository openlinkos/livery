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
    });
    const { status, stdout } = run("compare", before, after);
    expect(status).toBe(1);
    expect(stdout).toBe("orders, buttons: 1 lost\n  Export\n");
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
      "source, handlers: 1 lost\n  highlight\n",
    );
  });
});
