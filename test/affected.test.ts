import { describe, expect, it } from "vitest";
import { affectedBy, changedClasses, givesValues, type Seen } from "../cli/src/affected.ts";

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
    // The list of all pages goes into the frame, which is on every page.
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
    const main = now({ "src/main.tsx": more("src/main.tsx") });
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

describe("whether a file gives something away that does nothing by itself", () => {
  it.each([
    ["export function A() {}", false],
    ["export default function A() {}", false],
    ["function A() {}\nexport default A;", false],
    ["export const A = ({ a, b = (1) }: Props): Node => <i />;", false],
    ["export const A = async <T,>(one: T) => one;", false],
    ["export const A = forwardRef<Ref, Props>(function A() {});", false],
    ["export const A: (one: string) => void = (one) => {};", false],
    ["export type A = { one: string };\nexport interface B {}", false],
    ["const one = 1;", false],
    ["export const A = { one: 1 };", true],
    ["export const [a, b] = both();", true],
    ["export enum A { One }", true],
    ["const a = 1;\nexport { a };", true],
    ["const a = () => 1;\nexport { a };", false],
    ['export * from "./a";', true],
    ["export default { one: 1 };", true],
    ['register("one");\nexport function A() {}', false],
  ])("%s", (text, is) => {
    expect(givesValues(text)).toBe(is);
  });
});
