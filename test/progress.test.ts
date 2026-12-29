import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { rules } from "../cli/src/rules.ts";
import { fontsIn } from "../preview/scripts/fonts.ts";
import { capabilities, type Item, layerOf, layers } from "../preview/scripts/layers.ts";
import { start } from "../preview/scripts/new-style.ts";
import { renamedPlaces, renameIn } from "../preview/scripts/rename-style.ts";
import { codesIn, releaseIn, rowsIn, under, wrongReleases } from "../preview/src/documents.ts";

/** What `pnpm progress` says about a style that is whole, one that is only begun, and one that is half done. */
const made: string[] = [];
/** The folders stand two levels below the root, as those in styles/ do, and Git does not see them. */
const begin = (id: string) => {
  const folder = `.livery/${id}`;
  rmSync(folder, { recursive: true, force: true });
  made.push(folder);
  start(folder, id);
  return folder;
};
afterAll(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});
const progress = (...words: string[]) => {
  const { stdout, stderr } = spawnSync(
    "node",
    ["preview/scripts/progress.ts", ...words, "--json"],
    {
      encoding: "utf8",
    },
  );
  if (!stdout) throw new Error(stderr);
  const { items } = JSON.parse(stdout) as { items: Item[] };
  return {
    items,
    /** What it says about a part, with all places under it. */
    of: (words: string) => {
      const one = items.find((item) => item.what.includes(words));
      return one && `${one.state}: ${(one.more ?? []).join(" | ")}`;
    },
    named: (state: Item["state"]) =>
      items.filter((item) => item.state === state).map((item) => item.what),
  };
};

describe("pnpm progress", () => {
  it.each(["ledger", "docket"])("finds nothing missing in the files of %s", (id) => {
    const { items } = progress(id, "--files");
    expect(items.length).toBeGreaterThan(25);
    expect(items.filter((one) => one.state === "open")).toEqual([]);
  });

  it("says of a style that is only begun that every part is open, and what each page waits for", {
    timeout: 60_000,
  }, () => {
    const said = progress(begin("begun"));
    expect(said.named("done")).toEqual(["Every file of a style is there", "No page breaks"]);
    const first = said.items.filter((one) => one.state === "open").sort((a, b) => a.step - b.step);
    expect(first[0]).toMatchObject({ step: 2, layer: "People and principles" });
    expect(said.of("61 capabilities can be tried")).toMatch(/^waits: the frame: frame\.reach, /);
    expect(said.of("Every address of the example is drawn (0 of")).toContain("/flights/FS-214");
    expect(said.of("`promises` in style.json")).toContain(
      "`longest` is empty. The longest movement in milliseconds.",
    );
    expect(said.of("`promises` in style.json")).toContain("`radii` is empty. Every corner");
    // Whatever it says to read is there.
    const read = [...new Set(said.items.flatMap((one) => (one.read ? [one.read] : [])))];
    const lost = read.filter((one) => {
      const [path = "", heading] = one.split("#");
      const headings = existsSync(path) ? readFileSync(path, "utf8").match(/^#+ .+$/gm) : null;
      const anchors = headings?.map((line) => line.replace(/^#+ /, "").toLowerCase());
      return !(heading
        ? anchors?.some((one) => one.replace(/[^\w\s-]/g, "").replaceAll(" ", "-") === heading)
        : existsSync(path));
    });
    expect(read.length).toBeGreaterThan(5);
    expect(lost).toEqual([]);
  });

  it("says of a style that is half done what is there, what is wrong and what is missing", {
    timeout: 180_000,
  }, () => {
    const folder = begin("half");
    cpSync("test/half", folder, { recursive: true });
    const style = JSON.parse(readFileSync(`${folder}/style.json`, "utf8"));
    const { decisions, ...changes } = JSON.parse(readFileSync("test/half/changes.json", "utf8"));
    Object.assign(style, changes);
    Object.assign(style.decisions, decisions);
    writeFileSync(`${folder}/style.json`, JSON.stringify(style, null, 2));
    const said = progress(folder);

    // The reasons: two sections are written, and one principle rules nothing out.
    expect(said.of('"Who it is for", "Principles"')).toBe("done: ");
    expect(said.of("The tasks stand in an order")).toBe("done: ");
    expect(said.of("Three to five principles")).toBe(
      'open: "Nothing is hidden." does not say what it rules out',
    );
    expect(said.of('"Page composition"')).toBe('open: "Page composition" is not written yet');
    expect(said.of("The eighteen decisions")).toMatch(/^open: 16 of 18 have none: main-action, /);
    expect(said.of("far enough")).toContain("no position of half for any decision");

    // The values: one has no dark colour, one leads nowhere, and one colour stands in a component.
    expect(said.of("for light and one for dark")).toBe(
      "open: --text has one colour. `light-dark()` holds two",
    );
    expect(said.of("values in style.json that are not declared")).toBe(
      "open: style.json line: --line",
    );
    expect(said.of("values written outside of values/")).toBe(
      "open: components/button.css:3 #334455",
    );

    // One part is for this example alone.
    expect(said.of("imports that lead out of the style")).toBe(
      "open: components/link.tsx @openlinkos/livery-example: it is not under `dependencies` in package.json",
    );

    // The parts: one is shown, one is not, and one does not exist.
    expect(said.of("names in style.json that lead nowhere")).toBe(
      "open: style.json search: components/search.tsx does not exist",
    );
    expect(said.of("Every component of the vocabulary")).toMatch(/^open: 47 of 51 /);
    expect(said.of("Every component is shown at /parts")).toBe(
      "open: /parts/button: nothing is seen | /parts/search: nothing is seen",
    );
    expect(said.of("A comment above each component")).toContain("1 have none");

    // The pages: the frame and one list are there, one page breaks, and the others are named.
    expect(said.of("The frame is around the pages")).toBe("done: ");
    expect(said.of("The first list is drawn")).toBe("done: ");
    expect(said.of("No page breaks")).toMatch(/^open: \/orders: The orders are broken on purpose/);
    expect(said.of("Every address of the example is drawn (6 of 34)")).not.toMatch(/\/orders[, ]/);

    // What people can do: searching and opening work, sorting does not, and what has no page waits for it.
    const can = said.named("done").filter((one) => one.startsWith("People can do it"));
    expect(can).toEqual([
      "People can do it: list.search",
      "People can do it: list.open",
      "People can do it: frame.focus, frame.skip",
    ]);
    expect(said.of("list.sort: ")).toMatch(
      /^open: at 1440 and 390 pixels: waiting for getByRole\('button', { name: 'Name'.* \| How it is tried: It presses the button “Name”/,
    );
    expect(said.of("frame.reach: ")).toContain("name: 'Orders'");
    expect(said.of("The focus and the names of choices")).toContain("Ozone column");
    expect(said.of("`capabilities` in style.json")).toContain(
      "object.state is required and cannot be `has-not`",
    );
    const waits = said.of("can be tried when their page is drawn");
    expect(waits).toContain("/flights/FS-216: object.parts, object.parts-sort");
    expect(waits).toContain("/orders: list.many-states, list.sums");
    expect(waits).toContain("/parts/pagination: list.pages");
    expect(waits).not.toContain("list.unfold");
  });
});

it("gives a style another name, and leaves the word where it means something else", () => {
  const folder = begin("score");
  const write = (path: string, text: string) => {
    mkdirSync(dirname(`${folder}/${path}`), { recursive: true });
    writeFileSync(`${folder}/${path}`, text);
  };
  write(
    "components/score.tsx",
    'export const Score = ({ score }: { score: { best: number } }) => (\n  <b className="score-number" data-score-kind="best">\n    {score.best}\n  </b>\n);\n',
  );
  write("components/score.css", ".score-number {\n  color: var(--text);\n}\n");
  write(
    "style.css",
    '@layer score.base, score.components;\n@import "./components/score.css" layer(score.components);\n',
  );
  write(
    "RULES.md",
    '# Score: rules\n\n`import "./score/style.css"`\n\nWrite the score of a game.\n',
  );
  const left = renameIn(folder, "score", "tally");
  const has = (path: string) => readFileSync(`${folder}/${path}`, "utf8");
  expect(has("components/score.tsx")).toBe(
    'export const Score = ({ score }: { score: { best: number } }) => (\n  <b className="tally-number" data-tally-kind="best">\n    {score.best}\n  </b>\n);\n',
  );
  expect(has("components/score.css")).toContain(".tally-number {");
  expect(has("style.css")).toBe(
    '@layer tally.base, tally.components;\n@import "./components/score.css" layer(tally.components);\n',
  );
  expect(has("RULES.md")).toBe(
    '# Tally: rules\n\n`import "./tally/style.css"`\n\nWrite the score of a game.\n',
  );
  expect(JSON.parse(has("style.json"))).toMatchObject({
    id: "tally",
    name: "Tally",
    prefix: "tally-",
  });
  expect(JSON.parse(has("package.json")).name).toBe("@openlinkos/livery-style-tally");
  expect(left).toEqual([
    "RULES.md:5",
    "components/score.tsx:1",
    "components/score.tsx:3",
    "style.css:2",
  ]);
  const places = (name: string) =>
    `"positions": { "score": "By points" }, "taken": { "ledger": "score", "${name}": "score" }`;
  expect(renamedPlaces(places("score"), "score", "tally")).toBe(places("tally"));
  // What is only begun is the same as if it had been begun with the new name.
  const other = begin("harbour");
  expect(renameIn(other, "harbour", "place2")).toEqual([]);
  const fresh = `${folder}-fresh`;
  made.push(fresh);
  start(fresh, "place2");
  for (const path of ["style.json", "style.css", "RULES.md", "AUDIT.md", "values/values.css"])
    expect(readFileSync(`${other}/${path}`, "utf8"), path).toBe(
      readFileSync(`${fresh}/${path}`, "utf8"),
    );
});

it("takes no corners for an answer, and says that they are missing when nothing is written", () => {
  const folder = begin("square");
  const promised = () => {
    const { stdout } = spawnSync("node", ["preview/scripts/progress.ts", folder, "--files"], {
      encoding: "utf8",
    });
    return stdout;
  };
  expect(promised()).toContain("`radii` is empty");
  const style = JSON.parse(readFileSync(`${folder}/style.json`, "utf8"));
  style.promises.radii = [];
  writeFileSync(`${folder}/style.json`, JSON.stringify(style, null, 2));
  expect(promised()).not.toContain("`radii`");
  expect(promised()).toContain("`sizes` is empty");
});

it("sends people for the loading of the font to a place that speaks of it", () => {
  expect(rules.shift.fix).toContain('"Set up" in the RULES.md of the style');
  const setUp = (folder: string) => under(readFileSync(`${folder}/RULES.md`, "utf8"), "Set up");
  for (const id of ["ledger", "docket"])
    expect(setUp(`styles/${id}`)).toContain("Load the font before the first page is drawn");
  const folder = begin("place");
  expect(setUp(folder)).toContain("how the font is loaded before the first page is drawn");
  expect(progress(folder, "--files").of("RULES.md: signature")).toContain(
    '"Set up" is not written yet',
  );
});

it("finds the fonts of a style in whichever file of values/ they stand, or none", () => {
  const folder = begin("letters");
  expect(fontsIn(folder)).toBe("");
  cpSync("styles/ledger/fonts", `${folder}/fonts`, { recursive: true });
  const values = readFileSync(`${folder}/values/values.css`, "utf8");
  const font = "@font-face { font-family: Own; src: url('../fonts/geist-latin.woff2'); }";
  writeFileSync(`${folder}/values/values.css`, `${font}\n${values}`);
  expect(fontsIn(folder)).toMatch(
    /^@font-face \{ font-family: Own; src: url\("data:font\/woff2;base64,[\w+/=]+"\); \}$/,
  );
  expect(fontsIn("styles/ledger")).not.toContain("../fonts");
});

it("names what a style takes from outside of its folder, and not the libraries that it names", () => {
  const folder = begin("abroad");
  const write = (path: string, text: string) => {
    mkdirSync(dirname(`${folder}/${path}`), { recursive: true });
    writeFileSync(`${folder}/${path}`, text);
  };
  write(
    "components/menu.tsx",
    [
      'import { Menu } from "@base-ui/react/menu";',
      'import { flushSync } from "react-dom";',
      'import { app } from "../lib/app.ts";',
      '// import { text } from "@openlinkos/livery-example";',
      'export const from = "from here";',
      "",
      "import {",
      "  text,",
      '} from "@openlinkos/livery-example";',
      'export { words } from "../example/words.ts";',
      'export type { Row } from "../../ledger/components/table.tsx";',
      'const late = () => import("cmdk");',
      'import { App } from "../example";',
    ].join("\n"),
  );
  write(
    "values/fonts.css",
    '@font-face { src: url("../fonts/own.woff2"); }\n.x { background: url(data:image/png;base64,AA); }\n@import "../../docket/values/values.css";\n@import "base.css";\n@import "far.css";\n',
  );
  const { stdout } = spawnSync("node", ["cli/bin/livery.js", "check", folder, "--json"], {
    encoding: "utf8",
  });
  const counts = JSON.parse(stdout) as {
    what: string;
    found: { path: string; line: number; words: string }[];
  }[];
  const { found = [] } = counts.find((one) => one.what.startsWith("imports")) ?? {};
  expect(found.map(({ path, line, words }) => `${path}:${line} ${words.split(": ")[0]}`)).toEqual([
    "components/menu.tsx:7 @openlinkos/livery-example",
    "components/menu.tsx:10 ../example/words.ts",
    "components/menu.tsx:11 ../../ledger/components/table.tsx",
    "components/menu.tsx:12 cmdk",
    "components/menu.tsx:13 ../example",
    "values/fonts.css:3 ../../docket/values/values.css",
    "values/fonts.css:5 far.css",
  ]);
});

describe("the layers", () => {
  const document = readFileSync("spec/layers.md", "utf8");

  it("are the same in the document and in the command, and each capability belongs to one", () => {
    const titles = [...document.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
    expect(titles).toEqual(layers.filter((one) => one !== "Handing in"));
    expect(capabilities.filter((one) => !layerOf(one.id)).map((one) => one.id)).toEqual([]);
    const all = codesIn(document).filter((one) => capabilities.some(({ id }) => id === one));
    expect(all.length).toBe(capabilities.length);
  });
});

describe("a file of changes", () => {
  it("has the version and the day in every heading", () => {
    expect(releaseIn("1.0.0, 29 December 2026")).toEqual({ version: "1.0.0", date: "2026-12-29" });
    expect(releaseIn("Version 1, 26 December 2026")?.version).toBe("1");
    const file = (title: string) => `# Changes\n\n## ${title}\n\nThe first version.\n`;
    expect(wrongReleases("styles/x/CHANGES.md", file("1.0.0, 29 December 2026"))).toEqual([]);
    for (const title of ["1.0.0", "1.0.0 (29 December 2026)", "1.0.0, 2026-12-29", "1.0.0, soon"])
      expect(wrongReleases("styles/x/CHANGES.md", file(title))).toEqual([
        `styles/x/CHANGES.md: the heading "## ${title}" needs the version and the day, as in "## 1.0.0, 29 December 2026"`,
      ]);
  });
});

describe("the example application", () => {
  it("has a description that names every action, and nothing that is not there", async () => {
    const station = await import("../example/src/index.ts");
    const table = rowsIn(under(readFileSync("example/README.md", "utf8"), "Pages"));
    const names = table.flatMap(([, , ...cells]) => cells.flatMap(codesIn));
    const known = (name: string) =>
      name.startsWith("text.")
        ? name.slice(5) in station.text
        : name in station || name in station.actions;
    expect(names.filter((name) => !known(name))).toEqual([]);
    // A form saves itself, so nobody calls these.
    const inForms = /^(add|edit)(Flight|Stock|Order|Person|Party|Sample)$/;
    expect(
      Object.keys(station.actions).filter((name) => !names.includes(name) && !inForms.test(name)),
    ).toEqual([]);
  });
});
