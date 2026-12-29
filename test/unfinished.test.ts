import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Plan } from "../cli/src/plan.ts";
import type { Report } from "../cli/src/report.ts";

const command = resolve("cli/bin/livery.js");
/** A repository with the application in a folder of its own, as a product with a server beside it has it. */
let repository: string;
const at = (path: string) => join(repository, "web", path);
const read = (path: string) => readFileSync(at(path), "utf8");
const write = (path: string, text: string) => {
  mkdirSync(dirname(at(path)), { recursive: true });
  writeFileSync(at(path), text);
};
const run = (name: string, words: string[]) => {
  const { status, stdout, stderr } = spawnSync(name, words, {
    cwd: at(""),
    encoding: "utf8",
  });
  return { status, said: stdout + stderr };
};
const livery = (...words: string[]) => run("node", [command, ...words]);
const git = (...words: string[]) =>
  run("git", ["-c", "user.name=A", "-c", "user.email=a@example.com", ...words]).said.trim();
const commit = (words: string) => {
  git("add", "-A");
  git("commit", "-q", "-m", words);
};
const check = () => {
  const { status, said } = livery("check", "--files");
  return { status, first: said.split("\n")[0] ?? "", said };
};
const entries = () => (JSON.parse(livery("check", "--files", "--json").said) as Report).entries;

const pages = ["orders", "people", "places", "settings"];
/** The interface before: two style sheets, three shared components and pages that are made of both. */
function furnish() {
  write(
    "package.json",
    JSON.stringify({ dependencies: { react: "19.2.0", "react-dom": "19.2.0" } }),
  );
  write(
    "src/main.tsx",
    'import "./styles/app.css";\nimport { Orders } from "./pages/orders";\nexport const App = () => <Orders />;\n',
  );
  write(
    "src/styles/app.css",
    '@import "./tokens.css";\n.page { color: var(--ink); }\n.page-head { display: flex; }\n.badge { background: var(--paper); }\n.sheet { position: fixed; }\n',
  );
  write("src/styles/tokens.css", ":root { --ink: #222; --paper: #fff; }\n");
  write(
    "src/ui/index.ts",
    'export { Badge } from "./badge";\nexport { Modal } from "./modal";\nexport { Tabs } from "./tabs";\n',
  );
  write(
    "src/ui/badge.tsx",
    'export function Badge({ name }: { name: string }) {\n  return <span className="badge">{name}</span>;\n}\n',
  );
  write(
    "src/ui/modal.tsx",
    'export function Modal({ children }: { children: React.ReactNode }) {\n  return <dialog className="sheet">{children}</dialog>;\n}\n',
  );
  // Nothing uses it any more.
  write(
    "src/ui/tabs.tsx",
    'export const Tabs = () => (\n  <div className="page-head" role="tablist" />\n);\n',
  );
  for (const page of pages) {
    const name = `${page[0]?.toUpperCase()}${page.slice(1)}`;
    write(
      `src/pages/${page}.tsx`,
      `import { Badge, Modal } from "../ui";\n\nexport const ${name} = () => (\n  <main className="page">\n    <h1 className="page-head">${name}</h1>\n    <a href="/${page}">All</a>\n    <Badge name="late" />\n    <Modal>\n      <p>Sure?</p>\n    </Modal>\n  </main>\n);\n`,
    );
  }
}

beforeEach(() => {
  repository = realpathSync(mkdtempSync(join(tmpdir(), "livery-unfinished-")));
  mkdirSync(at(""), { recursive: true });
  writeFileSync(join(repository, "README.md"), "A product.\n");
  git("init", "-q", "..");
  furnish();
  commit("The interface before");
});
afterEach(() => rmSync(repository, { recursive: true, force: true }));

describe("a change of style that is not finished", () => {
  it("is said in the first line, before a page has changed", () => {
    livery("use", "docket");
    // Whether the style is in Git yet or not, the interface before is the same.
    const notKept = check();
    commit("Bring Docket in");
    const { status, first, said } = check();
    expect(first).toBe(notKept.first);
    expect(status).toBe(1);
    expect(first).toMatch(
      /^The change to Docket is not finished: 2 style sheets have rules of the interface before and 2 components of it are used where Docket has a part\. /,
    );
    expect(said).toContain("src/styles/app.css, src/styles/tokens.css");
    expect(said).toContain("Badge in src/ui/badge.tsx:1 (state)");
    expect(said).toContain("Modal in src/ui/modal.tsx:1 (dialog)");
    // Nothing draws it, so nothing has to take its place.
    expect(said).not.toContain("Tabs in");
  });

  it("is told from an adaptation, in which the pages keep their composition", () => {
    livery("use", "docket");
    commit("Bring Docket in");
    // The shared components draw with the new style, the old values name the new ones, and the pages stay.
    write("src/styles/tokens.css", ":root { --ink: var(--text); --paper: var(--case); }\n");
    write(
      "src/ui/modal.tsx",
      'import { Dialog } from "../docket/components/dialog";\n\nexport function Modal({ children }: { children: React.ReactNode }) {\n  return <Dialog title="" onClose={() => {}}><div className="sheet">{children}</div></Dialog>;\n}\n',
    );
    const button = "src/docket/components/button.css";
    write(button, `${read(button)}\n.docket-button { min-width: 80px; }\n`);
    rmSync(at("src/docket/recipes/public-page.tsx"));
    commit("Draw the console with Docket");
    const { status, first, said } = check();
    expect(status).toBe(1);
    expect(first).toMatch(
      /^The change to Docket is not finished: 2 style sheets have rules of the interface before, 1 component of it is used where Docket has a part and 1 file of Docket was changed\. /,
    );
    expect(said).toContain("Badge in src/ui/badge.tsx:1 (state)");
    // It draws with the dialog of Docket, so it is a component of the project like any other.
    expect(said).not.toContain("Modal in");
    expect(said).toContain("components/button.css");
    expect(
      entries()
        .filter((one) => /^(old-sheet|old-component|changed-style)$/.test(one.rule))
        .map((one) => `${one.rule} ${one.level} ${one.file}`),
    ).toEqual([
      "old-sheet error src/styles/app.css",
      "old-sheet error src/styles/tokens.css",
      "old-component error src/ui/badge.tsx",
      "changed-style look src/docket/components/button.css",
    ]);
  });

  it("is over when the pages are new, however it was committed", () => {
    const before = git("rev-parse", "HEAD");
    livery("use", "docket");
    commit("Bring Docket in");
    for (const page of pages)
      write(
        `src/pages/${page}.tsx`,
        `import { State } from "../docket/components/state";\nimport { SinglePage } from "../docket/recipes/single-page";\n\nexport const Page = () => (\n  <SinglePage title="${page}">\n    <div className="map">\n      <State kind="late" />\n    </div>\n  </SinglePage>\n);\n`,
      );
    rmSync(at("src/ui"), { recursive: true });
    rmSync(at("src/styles"), { recursive: true });
    // A sheet of the project itself may have a word in common with one of those before.
    write(
      "src/map.css",
      ".map { display: grid; }\n.map-legend { margin: 0; }\n.page { margin: 0; }\n",
    );
    write("src/main.tsx", 'import "./docket/style.css";\nimport "./map.css";\n');
    commit("Compose the pages anew");
    expect(check()).toEqual({
      status: 0,
      first: "No errors. Looked at the source alone.",
      said: "No errors. Looked at the source alone.\n",
    });
    // The same as one commit, which is what a merged pull request leaves.
    git("reset", "-q", "--soft", before);
    commit("Give the product another style");
    expect(check().status).toBe(0);
  });

  it("leaves out what the project has a reason for, and counts it", () => {
    livery("use", "docket");
    commit("Bring Docket in");
    const { exceptions } = {
      exceptions: ["old-sheet", "old-component"].map((rule) => ({
        rule,
        where: "src/",
        reason: "The page of the printer is not part of the application.",
      })),
    };
    write(".livery/project.json", JSON.stringify({ exceptions }));
    const { first } = check();
    expect(first).not.toContain("not finished");
    expect(first).toContain("4 excepted with a reason");
  });

  it("is not said of what the project wrote itself while it had another style", () => {
    rmSync(at("src"), { recursive: true });
    write("src/main.tsx", 'import "./chart.css";\nexport const App = () => null;\n');
    write("src/chart.css", ".plan { height: 40px; }\n");
    commit("Nothing drawn yet");
    livery("use", "ledger");
    write("src/tabs.tsx", 'export const Tabs = () => <div className="tabs" />;\n');
    write("src/own.css", ".tabs { display: flex; }\n");
    write(
      "src/main.tsx",
      'import "./own.css";\nimport { Tabs } from "./tabs";\nimport { Button } from "./ledger/components/button";\nexport const App = () => (\n  <Tabs>\n    <Button>Go</Button>\n  </Tabs>\n);\n',
    );
    commit("In Ledger");
    livery("switch", "docket", "--agreed");
    commit("Bring Docket in");
    expect(entries().map((one) => one.rule)).not.toContain("old-sheet");
    expect(entries().map((one) => one.rule)).not.toContain("old-component");
    // What names Ledger still is found by its names, and the change is not finished for that reason.
    const { first, said } = check();
    expect(first).toMatch(
      /^The change to Docket is not finished: \d files? names? something of the interface before\. /,
    );
    expect(said).toMatch(/^- \d files? with names of the interface before: .*src\/main\.tsx/m);
  });

  it("is not claimed and not denied without the commit before", () => {
    livery("use", "docket");
    rmSync(join(repository, ".git"), { recursive: true });
    const { first, said } = check();
    expect(first).not.toContain("not finished");
    expect(said).toContain("Git does not have the interface before");
  });

  it("is no matter in a project that began with the style", () => {
    rmSync(at("src"), { recursive: true });
    write("src/main.tsx", "export const App = () => null;\n");
    commit("Nothing drawn yet");
    livery("use", "docket");
    const button = "src/docket/components/button.css";
    write(button, `${read(button)}\n.docket-button { min-width: 80px; }\n`);
    expect(check().said).toBe("No errors. Looked at the source alone.\n");
  });
});

describe("the plan for an interface that was not made with Livery", () => {
  const plan = () => livery("switch", "docket", "--plan", "--files").said;

  it("names what has to be gone at the end, and is no plan for an adaptation", () => {
    const said = plan();
    expect(said).toContain("src/styles/app.css, src/styles/tokens.css");
    expect(said).toContain("Badge in src/ui/badge.tsx (state)");
    expect(said).toContain("Modal in src/ui/modal.tsx (dialog)");
    expect(said).toMatch(/page.*keeps? (its|their) old composition/i);
    const { remove } = JSON.parse(
      livery("switch", "docket", "--plan", "--files", "--json").said,
    ) as Plan;
    expect(remove.sheets).toEqual(["src/styles/app.css", "src/styles/tokens.css"]);
    expect(remove.components.map((one) => one.name)).toEqual(["Badge", "Modal"]);
    expect(existsSync(at("src/docket"))).toBe(false);
  });

  it("lists the pages that the source names when nobody has opened them", () => {
    const said = plan();
    for (const page of pages) expect(said).toContain(`/${page}`);
    expect(said).toContain("recipe");
    // Nobody has looked, and that is not the same as nothing found.
    expect(said).not.toContain("Nothing was found here");
  });

  it("is what the other commands say as well", () => {
    expect(livery("use", "docket").said).toContain("keep their old composition");
    expect(livery("guide", "start").said).toContain("still loads 2 style sheets");
    write("src/main.tsx", "export const App = () => null;\n");
    expect(livery("guide", "start").said).not.toContain("still loads");
  });
});
