import "@openlinkos/livery/base.css";
import base from "@openlinkos/livery/base.css?inline";
import layers from "@openlinkos/livery/layers.css?inline";
import { mount, suites } from "@openlinkos/livery-conformance";
import { afterEach, expect, test } from "vitest";
import moving from "../../../docs/spec/moving-a-product.md?raw";
import { base as target } from "./base.tsx";

// A product that changes over has both: its old pages with their CSS, and new ones with components.
// Neither may change the other, when the old CSS is loaded as the document says.

/** What nearly every product has somewhere, and as much as possible that a component also decides. */
const old = `
  * { margin: 0; padding: 0; }
  h1, h2, h3 { margin: 20px 0; font-size: 28px; letter-spacing: 2px; text-align: center; }
  a { color: rgb(0 0 128); text-decoration: underline; }
  ul, ol { padding-left: 30px; list-style: square; }
  li { margin: 5px 0; }
  p, dl, dd, dt, figure { margin: 16px 8px; }
  label { display: block; margin-bottom: 6px; font-weight: 700; }
  button { min-width: 90px; padding: 10px 20px; border: 2px solid rgb(0 0 128); background: gold; text-transform: uppercase; }
  input, textarea { width: 100%; height: 40px; border: 1px solid gray; }
  table { width: 50%; border: 1px solid; }
  th, td { padding: 9px; border: 1px solid; text-align: center; }
  code, pre { padding: 2px; background: silver; }
  nav, section, article, header, form { padding: 12px; border: 1px solid; }`;

const [, example = ""] = /```css\n([\s\S]*?)```/.exec(moving) ?? [];
const asWritten = example
  .replace('@import "@openlinkos/livery/layers.css";', layers)
  .replace(/@import "old\.css" layer\(([\w.]+)\);/, `@layer $1 { ${old} }`);

const sheets: Element[] = [];
afterEach(() => {
  for (const sheet of sheets.splice(0)) sheet.remove();
});

test("the example in the document can be read", () => {
  expect(asWritten).toContain(old);
  expect(asWritten).not.toContain("@import");
});

test("the old pages keep their look", () => {
  const page = `<h2>Orders</h2><p>All</p><a href="#">Back</a><ul><li>One</li></ul>
    <label>Name</label><input><button>Go</button><table><tr><td>1</td></tr></table>`;
  const decided = [
    ...["margin", "padding", "border-width", "text-decoration-line", "text-transform"],
    ...["list-style-type", "display", "text-align", "letter-spacing", "min-width"],
  ];
  const looks = (css: readonly string[]) => {
    const frame = document.createElement("iframe");
    document.body.append(frame);
    sheets.push(frame);
    const { contentDocument: inside, contentWindow: view } = frame;
    if (!inside || !view) throw new Error("no frame");
    for (const text of css) {
      const sheet = inside.createElement("style");
      sheet.textContent = text;
      inside.head.append(sheet);
    }
    inside.body.innerHTML = page;
    return [...inside.body.querySelectorAll("*")].flatMap((element) => {
      const look = view.getComputedStyle(element);
      return decided.map((name) => `${element.tagName} ${name}: ${look.getPropertyValue(name)}`);
    });
  };
  const before = looks([old]);
  expect(before.length).toBeGreaterThan(50);
  // Whichever of the two sheets the page loads first.
  expect(looks([asWritten, base])).toEqual(before);
  expect(looks([base, asWritten])).toEqual(before);
});

test.each(Object.values(suites))("$definition.name does not notice the old CSS", async (suite) => {
  const props = typeof suite.base === "function" ? suite.base(target.components) : suite.base;
  await mount(target, suite.definition.name, props);
  const looks = () =>
    [...document.querySelectorAll<HTMLElement | SVGElement>("[data-livery]")]
      .filter((element) => !(element instanceof SVGElement))
      .flatMap((element) => {
        const look = getComputedStyle(element);
        const all = [...look].map((name) => `${name}: ${look.getPropertyValue(name)}`);
        return all.map((line) => `${element.dataset.livery} ${line}`);
      });
  const before = looks();
  const sheet = document.createElement("style");
  sheet.textContent = asWritten;
  document.head.append(sheet);
  sheets.push(sheet);
  const after = looks();
  expect(after.filter((line, index) => line !== before[index]).slice(0, 20)).toEqual([]);
});
