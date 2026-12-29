import { describe, expect, it } from "vitest";
import { affectedBy, changedClasses, type Seen } from "../cli/src/affected.ts";
import { changedValues, moduleOf } from "../cli/src/modules.ts";

/** An application with a frame, a list that two pages use, and a dialog that only one of them opens. */
const before: Record<string, string> = {
  "src/main.tsx": `import { pages } from "./pages";\nimport "./app.css";\ncreateRoot(document.body).render(<App pages={pages} />);\nfunction App() {}\n`,
  "src/pages/index.ts": `import { Orders } from "./orders";\nimport { Boats } from "./boats";\nexport const pages = [Orders, Boats];\n`,
  "src/pages/orders.tsx": `import { List } from "@/ui/list";\nimport { states } from "../data/states";\nexport function Orders() { return <List names={states} />; }\n`,
  "src/pages/boats.tsx": `import { List } from "@/ui/list";\nexport const Boats = () => <List names={[]} />;\n`,
  "src/ui/list.tsx": `export function List({ names }: { names: string[] }) { return <ul className="list">{names}</ul>; }\n`,
  "src/ui/dialog.tsx": `export const Dialog = memo(function Dialog() { return <div className="dialog" />; });\n`,
  "src/data/states.ts": `export const states = ["open", "sent"];\n`,
  "src/app.css": `.list { color: red }\n@media (width < 600px) {\n  .dialog { inset: 0 }\n  .list { gap: 0 }\n}\n`,
};
const everywhere = ["src/main.tsx"];
const seen: Seen = {
  loaded: Object.keys(before).filter((one) => !one.endsWith(".css")),
  ran: {
    "/": everywhere,
    "/orders": [...everywhere, "src/pages/orders.tsx", "src/ui/list.tsx"],
    "/boats": [...everywhere, "src/pages/boats.tsx", "src/ui/list.tsx", "src/ui/dialog.tsx"],
  },
  classes: { "/": [], "/orders": ["list"], "/boats": ["list", "dialog"] },
  unsure: [],
};
const now = (changes: Record<string, string | undefined>) =>
  affectedBy(before, { ...before, ...changes }, seen);
const more = (path: string) => `${before[path]}// Something else.\nfunction more() {}\n`;

describe("on which pages a changed file can be noticed", () => {
  it("is those on which something of it has run", () => {
    expect(now({}).shapes).toEqual([]);
    expect(now({ "src/pages/orders.tsx": more("src/pages/orders.tsx") })).toEqual({
      shapes: ["/orders"],
      files: [{ path: "src/pages/orders.tsx", shapes: ["/orders"] }],
    });
    expect(now({ "src/ui/list.tsx": more("src/ui/list.tsx") }).shapes).toEqual([
      "/boats",
      "/orders",
    ]);
    expect(now({ "src/ui/dialog.tsx": more("src/ui/dialog.tsx") }).shapes).toEqual(["/boats"]);
  });

  it("is those that use what it gives away, when that is no component", () => {
    const states = `export const states = ["open", "sent", "late"];\n`;
    expect(now({ "src/data/states.ts": states }).shapes).toEqual(["/orders"]);
    // The list of all pages goes into what is done when the application begins.
    const pages = before["src/pages/index.ts"]?.replace("Orders, Boats", "Boats, Orders");
    expect(now({ "src/pages/index.ts": pages }).shapes).toEqual(["/", "/boats", "/orders"]);
    // A list that is no script has nothing that runs.
    const json = {
      ...before,
      "src/data/kinds.json": "[1]",
      "src/pages/boats.tsx": `import kinds from "../data/kinds.json";\n${before["src/pages/boats.tsx"]}`,
    };
    const loaded = [...seen.loaded, "src/data/kinds.json"];
    expect(
      affectedBy(json, { ...json, "src/data/kinds.json": "[2]" }, { ...seen, loaded }).shapes,
    ).toEqual(["/boats"]);
  });

  it("is none for a file that only says of what kind something is", () => {
    const types = "export type Boat = { name: string };\nexport interface Order {}\n";
    expect(now({ "src/data/types.ts": types }).shapes).toEqual([]);
  });

  it("follows a value from file to file, and only to those who take it", () => {
    const more = {
      ...before,
      "src/ui/index.ts": `export * from "./sizes";\nexport { List } from "./list";\n`,
      "src/ui/sizes.ts": `const step = 4;\nexport const gap = step * 2;\nexport const wide = 900;\nexport function round() {}\n`,
      "src/ui/list.tsx": `import { gap } from "./sizes";\nconst own = { gap };\n${before["src/ui/list.tsx"]}`,
      "src/pages/orders.tsx": `import { wide } from "@/ui";\n${before["src/pages/orders.tsx"]}`,
    };
    const all = { ...seen, loaded: [...seen.loaded, "src/ui/sizes.ts", "src/ui/index.ts"] };
    const after = (from: string, to: string) =>
      affectedBy(
        more,
        { ...more, "src/ui/sizes.ts": more["src/ui/sizes.ts"].replace(from, to) },
        all,
      ).shapes;
    expect(after("900", "800")).toEqual(["/orders"]);
    expect(after("step = 4", "step = 5")).toEqual(["/boats", "/orders"]);
    // It ran nowhere, and nobody has got another value.
    expect(after("round() {}", "round() { return 1; }")).toEqual([]);
  });

  it("is those of the files that take it, when it is new", () => {
    expect(
      now({
        "src/ui/count.tsx": "export function Count() {}\n",
        "src/pages/boats.tsx": `import { Count } from "../ui/count";\n${before["src/pages/boats.tsx"]}`,
      }).shapes,
    ).toEqual(["/boats"]);
  });

  it("is every page when nobody can tell", () => {
    // A framework can make a page of a file that no other one takes.
    const alone = now({ "src/pages/new.tsx": "export function New() {}\n" });
    expect(alone.all).toContain("src/pages/new.tsx");
    // What is done once, when the application begins.
    const main = now({ "src/main.tsx": before["src/main.tsx"]?.replace("document.body", "place") });
    expect(main).toMatchObject({ shapes: ["/", "/boats", "/orders"], all: expect.any(String) });
    // A value that somebody takes by a name that says nothing of its place.
    const colours = { ...before, "src/colours.ts": "export const colours = [1];\n" };
    const taken = affectedBy(
      colours,
      { ...colours, "src/colours.ts": "export const colours = [2];\n" },
      { ...seen, loaded: [...seen.loaded, "src/colours.ts"] },
    );
    expect(taken.all).toContain("src/colours.ts");
    // The server has sent one file that is put together from all, so nothing is known of any.
    const built = affectedBy(
      before,
      { ...before, "src/ui/list.tsx": "" },
      { ...seen, loaded: [], blind: "the server sends files that were built" },
    );
    expect(built).toMatchObject({
      shapes: ["/", "/boats", "/orders"],
      all: expect.stringContaining("built"),
    });
  });

  it("is also a page that could not be followed", () => {
    const [path, text] = ["src/ui/dialog.tsx", more("src/ui/dialog.tsx")];
    const { shapes } = affectedBy(before, { ...before, [path]: text }, { ...seen, unsure: ["/"] });
    expect(shapes).toEqual(["/", "/boats"]);
  });

  it("is everything when a file can be the one that another name stands for", () => {
    const after = (line: string) => {
      const some = {
        ...before,
        "src/theme.ts": "export const gap = 4;\n",
        "src/pages/boats.tsx": `import { gap } from "../theme";\n${before["src/pages/boats.tsx"]}`,
        "src/pages/orders.tsx": `${line}\n${before["src/pages/orders.tsx"]}`,
      };
      return affectedBy(
        some,
        { ...some, "src/theme.ts": "export const gap = 8;\n" },
        { ...seen, loaded: [...seen.loaded, "src/theme.ts"] },
      );
    };
    expect(after('import { gap } from "react";').shapes).toEqual(["/boats"]);
    expect(after('import { gap } from "@/logo.svg";').shapes).toEqual(["/boats"]);
    expect(after('import { gap } from "theme";').shapes).toEqual(["/boats", "/orders"]);
    expect(after('import { gap } from "#sizes";').all).toBeDefined();
    expect(after('import { gap } from "@/sizes";').all).toBeDefined();
  });

  it("is none for a file that no page has loaded and nobody names", () => {
    const alone = { ...before, "src/ui/badge.tsx": "export const Badge = () => <b />;\n" };
    const after = (more = {}) =>
      affectedBy(
        { ...alone, ...more },
        { ...alone, ...more, "src/ui/badge.tsx": "export const Badge = () => <i />;\n" },
        seen,
      );
    expect(after()).toMatchObject({ shapes: [], files: [{ path: "src/ui/badge.tsx" }] });
    expect(after({ "src/work.ts": 'start("/ui/badge.tsx");\n' }).all).toBeDefined();
  });

  it("is none for a test", () => {
    expect(now({ "src/pages/boats.test.tsx": "it()" }).shapes).toEqual([]);
  });

  it("is those that have an element of the changed rules, for a sheet", () => {
    const css = before["src/app.css"] ?? "";
    const dialog = now({ "src/app.css": css.replace("inset: 0", "inset: auto") });
    expect(dialog.shapes).toEqual(["/boats"]);
    // The body has no class, and a value is used wherever somebody likes.
    expect(now({ "src/app.css": `${css}:root { --gap: 4px }` }).all).toContain("src/app.css");
  });
});

describe("a sheet that was changed", () => {
  it("names the classes of the rules that are others", () => {
    const css = ".a { color: red } .b:hover > .c { color: blue }";
    expect(changedClasses(css, `/* The same. */\n${css.replaceAll(" ", "\n")}`)).toEqual([]);
    expect(changedClasses(css, css.replace("blue", "green"))).toEqual(["b", "c"]);
    expect(changedClasses(css, `${css} .a { .d { gap: 0 } }`)).toEqual(["a", "d"]);
    expect(changedClasses(css, css.replace(".a {", ":not(.a) {"))).toBeUndefined();
    expect(changedClasses(css, css.replace(".a {", ".a, ul {"))).toBeUndefined();
    expect(changedClasses(css, css.replace(".a {", ".a, .e:is(ul, ol) {"))).toEqual(["a", "e"]);
    // Which of two rules comes later decides which one holds.
    const [a = "", b = ""] = css.split(/(?<=\}) /);
    expect(changedClasses(css, `${b} ${a}`)).toBeUndefined();
  });
});

describe("the values that a file gives away", () => {
  const before = `
import { size } from "./size";
const base = [1];
export const list = [...base, 2];
export const other = { size };
export function A() { return list; }
export const B = memo(function B() { return 1; });
B.displayName = "B";
export { base as first };
`;
  const changed = (from: string, to: string) => {
    expect(before).toContain(from);
    return changedValues(moduleOf(before), moduleOf(before.replace(from, to))).sort();
  };

  it("are no others when only a function has changed", () => {
    expect(changed("return list;", "return [];")).toEqual([]);
    expect(changed("return 1;", "return 2;")).toEqual([]);
    expect(changed("export function A", "// A list.\nexport function A")).toEqual([]);
    expect(changed("export function A", "type Size = number;\nexport function A")).toEqual([]);
  });

  it("are others when anything has changed of which they are made", () => {
    expect(changed("[1]", "[3]")).toEqual(["first", "list"]);
    expect(changed('"./size"', '"./sizes"')).toEqual(["other"]);
    expect(changed("other = { size }", "other = { size, list }")).toEqual(["other"]);
    expect(changed("export const list", "export const items")).toEqual(["items", "list"]);
  });

  it("are told from functions, however these are written", () => {
    const isValue = (text: string) => changedValues(moduleOf(""), moduleOf(text)).length > 0;
    for (const work of [
      "export default function A() {}",
      "function A() {}\nexport default A;",
      "export const A = ({ a, b = (1) }: Props): Node => <i />;",
      "export const A = async <T,>(one: T) => one;",
      "export const A = forwardRef<Ref, Props>(function A() {});",
      "export const A: (one: string) => void = (one) => {};",
      "export class A {}",
      'export function A() {}\nA.displayName = "A";',
      "export type A = { one: string };\nexport interface B {}",
      "const one = 1;",
    ])
      expect(isValue(work), work).toBe(false);
    for (const value of [
      "export const [a, b] = both();",
      "export enum A { One }",
      "const a = 1;\nexport { a };",
      'export * from "./a";',
      "export default { one: 1 };",
      "export const a = 1, b = () => 1;",
      "export function A() {}\nA.columns = [1];",
      "export class A {\n  static columns = [1];\n}",
    ])
      expect(isValue(value), value).toBe(true);
  });
});
