import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { content } from "../cli/src/content.ts";
import type { Plan } from "../cli/src/plan.ts";
import type { Lock } from "../cli/src/project.ts";
import { type Manifest, partsOf } from "../cli/src/styles.ts";
import { canOf, partsUsed } from "../cli/src/uses.ts";

const command = resolve("cli/bin/livery.js");
let project: string;
const at = (path: string) => join(project, path);
const write = (path: string, text: string) => {
  mkdirSync(dirname(at(path)), { recursive: true });
  writeFileSync(at(path), text);
};
const livery = (...words: string[]) => {
  const { status, stdout, stderr } = spawnSync("node", [command, ...words], {
    cwd: project,
    encoding: "utf8",
  });
  return { status, said: stdout + stderr };
};
const lock = () => JSON.parse(readFileSync(at(".livery/lock.json"), "utf8")) as Lock;
const manifestOf = (id: string) =>
  JSON.parse(readFileSync(`styles/${id}/style.json`, "utf8")) as Manifest;
const planOf = (style: string) =>
  JSON.parse(livery("switch", style, "--plan", "--files", "--json").said) as Plan;

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "livery-switch-"));
  write(
    "package.json",
    JSON.stringify({ dependencies: { react: "19.2.0", "react-dom": "19.2.0" } }),
  );
  mkdirSync(at("src"), { recursive: true });
  livery("use", "ledger");
});
afterEach(() => rmSync(project, { recursive: true, force: true }));

const list = `import { Table, type Column } from "../ledger/components/table";
import { ListPage as Page } from "../ledger/recipes/list-page";

export const Orders = ({ rows }: { rows: Order[] }) => (
  <Page title="Orders" search={{ label: "Search", value: "", onChange: () => {} }}>
    <Table<Order>
      label="Orders"
      rows={rows}
      columns={[{ key: "a", label: "a > b", cell: (row) => <b title="onSort">{row.name}</b> }]}
      SORT
    />
  </Page>
);
`;

describe("livery switch", () => {
  it("copies a style that has everything, and says that the record comes next", () => {
    write("src/pages/orders.tsx", list.replace("SORT", ""));
    // Without a browser nobody has seen the pages, so it does not go on by itself.
    const blind = livery("switch", "docket", "--files");
    expect(blind.status).toBe(2);
    expect(blind.said).toContain("Nothing was found here that Docket does not have.");
    expect(lock().style).toBe("ledger");
    const { status, said } = livery("switch", "docket", "--agreed");
    expect(status).toBe(0);
    expect(lock()).toMatchObject({ style: "docket", old: "src/ledger" });
    expect(said).toContain("livery.mjs record");
    expect(said.indexOf(" record")).toBeLessThan(said.indexOf(" compare"));
  });

  it("says at its beginning that a plan without a browser can lack pages, and how to make it again", () => {
    // The last page has something that Docket cannot do, and the end of the plan is then the question about it.
    for (const more of ["", "onSort={() => {}}"]) {
      write("src/pages/orders.tsx", list.replace("SORT", more));
      const first = (...words: string[]) =>
        spawnSync("node", [command, "switch", "docket", "--plan", ...words], {
          cwd: project,
          encoding: "utf8",
          // pnpm names the packages of this repository here, and Playwright is among them.
          env: { ...process.env, NODE_PATH: "" },
        })
          .stdout.split("\n")
          .slice(0, 4);
      const again =
        "Start the application and make the plan again: node .livery/livery.mjs switch docket --plan --url <address>";
      expect(first()).toEqual([
        expect.stringMatching(/^From Ledger \S+ to Docket \S+\. Nothing was changed\.$/),
        "This plan comes from the source alone. It can lack pages, and things that people do on them, because no page was opened:",
        expect.stringMatching(/^ {2}.*no Playwright\. Install it: npm install -D playwright && /),
        again,
      ]);
      expect(first("--files").slice(2)).toEqual(["  --files was given", again]);
    }
  });

  it("names what the new style cannot do, where the project does it, and asks one question", () => {
    write("src/pages/orders.tsx", list.replace("SORT", "onSort={() => {}} actions={() => null}"));
    const { status, said } = livery("switch", "docket", "--files");
    expect(status).toBe(1);
    expect(lock().style).toBe("ledger");
    expect(said).toContain("list.sort-all");
    expect(said).toContain("src/pages/orders.tsx:6");
    expect(said.match(/Ask the person/g)).toHaveLength(1);
    const plan = planOf("docket");
    expect(plan.lost.map((one) => one.id)).toEqual(["list.sort-all"]);
    expect(plan.otherwise.map((one) => one.id)).toEqual(["list.row-act"]);
    expect(said.split("\n").length).toBeLessThan(45);
  });

  it("says what an earlier change left out and the new style can bring back", () => {
    write("src/pages/orders.tsx", list.replace("SORT", ""));
    const entry = {
      where: ["/orders at 1440"],
      why: "The style had no place for it",
      from: "Docket 1.1.0",
      to: "Ledger 1.2.0",
      on: "2026-12-01",
    };
    write(
      ".livery/dropped.json",
      JSON.stringify([
        { id: "f1", what: "The records of each state together", needs: "list.group", ...entry },
        { id: "f2", what: "Unfolding a row", needs: "list.unfold", ...entry },
        { id: "f3", what: "Came back", needs: "list.group", back: "2026-12-02", ...entry },
      ]),
    );
    const plan = planOf("docket");
    expect(plan.dropped.map((one) => [one.id, one.can])).toEqual([
      ["f1", "yes"],
      ["f2", "no"],
    ]);
    const { said } = livery("switch", "docket", "--plan", "--files");
    expect(said).toContain("The records of each state together (/orders at 1440");
    expect(said).not.toContain("Unfolding a row");
  });

  it("proposes a recipe for each page, and names what was changed in the old style", () => {
    write("src/pages/orders.tsx", list.replace("SORT", ""));
    const button = "src/ledger/components/button.css";
    write(button, `${readFileSync(at(button), "utf8")}\n.ledger-button { min-width: 80px; }\n`);
    const plan = planOf("docket");
    expect(plan.compose).toEqual([{ page: "src/pages/orders.tsx", recipe: "list", holds: [] }]);
    // What the project wrote beside a style of Livery stays, so nothing of it is named.
    expect(plan.remove).toEqual({ sheets: [], components: [] });
    expect(plan.changed).toEqual(["components/button.css"]);
    const { said } = livery("switch", "docket", "--plan", "--files");
    expect(said).toContain("The project has changed 1 file of its copy of Ledger");
  });

  it("does not begin a change that leads nowhere", () => {
    expect(livery("switch", "docket", "--plan", "--files").said).toContain("no interface yet");
    write("src/pages/orders.tsx", list);
    expect(livery("switch", "ledger").said).toContain("livery.mjs update");
    livery("switch", "docket", "--agreed");
    // The pages are still those of Ledger, and Docket stands beside them already.
    const { said } = livery("switch", "docket", "--agreed");
    expect(said).toContain("Docket");
    expect(said).toContain("livery.mjs record");
  });
});

describe("what a project uses of its style", () => {
  it("is read from the tags, whatever the file calls the component", () => {
    const text = list.replace("SORT", "onSort={() => {}}\n      {...more}");
    const used = partsUsed([{ path: "a.tsx", text }], {
      path: "src/ledger",
      manifest: manifestOf("ledger"),
    });
    expect(used).toEqual([
      {
        part: "table",
        path: "a.tsx",
        line: 6,
        props: ["label", "rows", "columns", "onSort", "..."],
      },
      { part: "list", path: "a.tsx", line: 5, props: ["title", "search"] },
    ]);
    const other = { path: "src/docket", manifest: manifestOf("docket") };
    expect(partsUsed([{ path: "a.tsx", text }], other)).toEqual([]);
  });

  it("is told apart by names that the specification has", () => {
    const { capabilities, details, places } = content.uses;
    const known = new Set(content.capabilities.map((one) => one.id));
    for (const id of Object.keys(capabilities)) expect(known).toContain(id);
    for (const id of Object.keys(details)) expect(known).not.toContain(id);
    for (const id of ["ledger", "docket"]) {
      const manifest = manifestOf(id);
      const parts = new Set(partsOf(manifest).map((one) => one.name));
      const read = (path: string) => readFileSync(`styles/${id}/${path}`, "utf8");
      for (const one of Object.keys(details)) expect(canOf(manifest, one, read), one).toBeDefined();
      for (const { decision } of places) expect(manifest.decisions).toHaveProperty(decision);
      for (const { part } of [...Object.values(capabilities), ...Object.values(details)])
        expect([...parts, "command-palette"], part).toContain(part);
    }
    expect(
      canOf(manifestOf("docket"), "frame.fold", (path) =>
        readFileSync(`styles/docket/${path}`, "utf8"),
      ),
    ).toEqual({ "has-not": expect.any(String) });
  });
});
