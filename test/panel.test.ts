import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { compareAll } from "../cli/src/compare.ts";
import { draftOf } from "../cli/src/flows.ts";
import { type Gathered, gather } from "../cli/src/gather.ts";
import { entered, walkAll } from "../cli/src/record.ts";
import { type Recorded, summaryOf } from "../cli/src/summary.ts";
import { served } from "./check/served.ts";
import { lendPlaywright } from "./record/app.ts";

/** Where the form for a new pump stands: over the list, beside it in the same page, or on a page of its own. */
const ways = ["dialog", "panel", "page"] as const;
type Way = (typeof ways)[number];
interface Look {
  way: Way;
  /** Around the fields stands a `<form>`, or only something with a button in it. */
  hasForm: boolean;
  /** What is not there any more. */
  lost?: ("seal" | "book" | "send" | "window" | "cut" | "all")[];
}

/**
 * One form in three places, with everything that a form hides at first: fields that belong to one choice, fields
 * behind a button, a link, and a button that leads to another page. Nothing about the panel says what it is.
 */
const script = ({ way, hasForm, lost = [] }: Look) => `
const main = document.querySelector("main");
const at = location.pathname;
const tag = ${JSON.stringify(hasForm ? "form" : "div")};
const has = (one) => !${JSON.stringify(lost)}.includes(one);
const field = (label) => \`<p><label>\${label} <input name="\${label.toLowerCase()}"></label></p>\`;
const kinds = {
  Water: field("Litres"),
  Oil: field("Grade") + (has("seal") ? field("Seal") : "") + (has("book") ? '<button type="button" data-to="/help/book">Look it up</button>' : ""),
};
const entry = \`<\${tag} id="entry">
  <div role="radiogroup" aria-label="Kind">\${Object.keys(kinds).map((one, at) => \`<button type="button" role="radio" aria-checked="\${at === 0}">\${one}</button>\`).join("")}</div>
  \${field("Name")}<div id="own">\${kinds.Water}</div>
  <button type="button" aria-expanded="false">More</button>
  <div id="more" hidden>\${field("Note")}<a href="/help/notes">What goes into a note</a></div>
  <button\${has("window") ? "" : ' style="position: fixed; top: 120vh"'}\${has("cut") ? "" : ' style="clip-path: inset(100%)"'}>Add</button></\${tag}>\`;
const send = () => {
  const names = [...document.querySelectorAll("#entry input")].map((one) => [one.name, one.value]);
  if (has("send")) fetch("/api/pumps", { method: "POST", body: JSON.stringify(Object.fromEntries(names)) }).catch(() => {});
};
addEventListener("submit", (event) => { event.preventDefault(); send(); });
addEventListener("click", ({ target }) => {
  if (!target.matches("#entry button")) return;
  const name = target.textContent;
  if (target.dataset.to) location.href = target.dataset.to;
  else if (name in kinds) {
    for (const one of document.querySelectorAll("[role=radio]")) one.setAttribute("aria-checked", one === target);
    document.querySelector("#own").innerHTML = kinds[name];
  } else if (name === "More") {
    document.querySelector("#more").hidden = false;
    target.setAttribute("aria-expanded", "true");
  } else if (!${hasForm}) send();
});
if (at === "/new" && ${way === "page"}) main.innerHTML = "<h1>Add a pump</h1>" + entry;
else if (at === "/") {
  const add = ${JSON.stringify(way === "page" ? '<a href="/new">Add pump</a>' : '<button type="button" id="add">Add pump</button>')};
  main.innerHTML = \`<h1>Pumps</h1><p>\${has("all") ? add : ""} <label>Search <input type="search"></label></p>
    <ul>\${["North", "South", "Quay"].map((one) => \`<li>\${one} <button>Stop \${one}</button></li>\`).join("")}</ul>\`;
  document.querySelector("#add")?.addEventListener("click", () => {
    if (document.querySelector("#entry")) return;
    const place = document.createElement(${JSON.stringify(way === "dialog" ? "dialog" : "div")});
    place.innerHTML = "<h2>Add a pump</h2>" + entry;
    main.append(place);
    place.showModal?.();
  });
} else main.innerHTML = at.startsWith("/help") ? "<h1>Help</h1><p>This is " + at + "</p>" : "<h1>There is no such page</h1>";
`;
const pageOf = (look: Look) =>
  `<!doctype html><html lang="en"><title>Station</title><meta name="viewport" content="width=device-width"><style>button, a, input { min-height: 24px } nav { display: flex; gap: 16px }</style><nav><a href="/">Pumps</a> <a href="/help">Help</a></nav><main></main><script type="module">${script(look)}</script></html>`;

const minutes = 60_000;
let root: string;
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "livery-panel-"));
  lendPlaywright(root);
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const on = <Result>(look: Look, work: (url: string) => Promise<Result>) =>
  served((path) => (path.startsWith("/api/") ? undefined : pageOf(look)), work);
/** The comparison opens every address that the interface had before, also one that is not there any more. */
const first = Object.fromEntries(["/", "/new", "/help"].map((one) => [one, one]));
const gathered = (look: Look) =>
  on(look, (url) => gather(root, { url, source: [], style: [], first }));
/** What the wiring of one lacks beside the other, and what is only different. */
const compare = (before: Gathered, after: Gathered) => {
  const record = { ...summaryOf(before), flows: [] } as unknown as Recorded;
  const { items, differences } = compareAll(record, summaryOf(after), [], after.unpressed);
  return {
    lost: items.filter((one) => one.layer === "wiring").map((one) => `${one.state}: ${one.what}`),
    differences,
  };
};

for (const hasForm of [true, false])
  describe(hasForm ? "a form" : "fields with a button and no form around them", () => {
    const seen = new Map<Way, Gathered>();
    const of = (way: Way) => seen.get(way) as Gathered;

    beforeAll(async () => {
      for (const way of ways) seen.set(way, await gathered({ way, hasForm }));
    }, 5 * minutes);

    it.each(ways)("is read whole in a %s", (way) => {
      const { forms, submits, links } = summaryOf(of(way));
      expect(
        forms.map(({ title, button, fields }) => ({
          title,
          button,
          fields: fields.map((one) => one.label).sort(),
        })),
      ).toEqual([
        {
          title: "Add a pump",
          button: "Add",
          fields: ["Grade", "Kind", "Litres", "Name", "Note", "Seal"],
        },
      ]);
      // The same at both widths, whatever lies over the page and whatever stands in it.
      const [form] = forms;
      expect(form?.on.map((one) => one.split(" ")[1]).sort()).toEqual(["1440", "390"]);
      expect(submits.map(({ title, button, effect }) => [title, button, effect?.sends])).toEqual([
        ["Add a pump", "Add", [expect.stringMatching(/^POST \/api\/pumps with /)]],
      ]);
      expect(Object.keys(links)).toEqual(expect.arrayContaining(["/help/notes", "/help/book"]));
    });

    it.each(
      ways.flatMap((one) => ways.filter((it) => it !== one).map((other) => [one, other] as const)),
    )("is all there when it was in a %s and is in a %s now", (one, other) => {
      const { lost, differences } = compare(of(one), of(other));
      expect(lost).toEqual([]);
      if (one === "page") {
        // Nobody can open it by its address any more, and that is said.
        expect(differences).toContain(
          '/new is no page of its own any more, and the form "Add a pump" opens on /',
        );
      }
    });

    it(
      "is filled in and sent in the same steps in a dialog and in a panel",
      async () => {
        const flows = draftOf(of("dialog"));
        expect(flows.flows).toMatchObject([
          {
            goal: "Add a pump",
            start: "/",
            steps: ["Add pump", { fill: "Name" }, { fill: "Litres" }, "Add"],
          },
        ]);
        expect(draftOf(of("panel"))).toEqual(flows);
        await on({ way: "panel", hasForm }, async (url) => {
          const { done } = await entered(root, url, (enter, below) => walkAll(enter, below, flows));
          expect(done.map((one) => one.why)).toEqual([undefined, undefined]);
        });
      },
      minutes,
    );

    it(
      "is missed where something of it is gone",
      async () => {
        const less = await gathered({ way: "panel", hasForm, lost: ["seal", "book", "send"] });
        expect(compare(of("dialog"), less).lost).toEqual([
          "gone: Nothing leads to /help/book any more",
          'gone: The field "Seal" is not in the form "Add a pump" any more',
          expect.stringMatching(/^gone: "Add" of "Add a pump" does not send POST \/api\/pumps /),
        ]);
        // The button is there, and nobody gets to it with a pointer.
        for (const how of ["window", "cut"] as const) {
          const less = await gathered({ way: "panel", hasForm, lost: [how] });
          expect(compare(of("dialog"), less).lost).toEqual([
            'gone: "Add" of "Add a pump" cannot be pressed any more: no pointer gets to it, because it is cut off, covered or outside of the window',
          ]);
        }
        // It is still there, and nothing leads to it.
        const alone = await gathered({ way: "page", hasForm, lost: ["all"] });
        expect(compare(of("page"), alone).lost).toEqual([
          'gone: Nothing leads to /new any more (it was "Add pump")',
        ]);
        const none = await gathered({ way: "panel", hasForm, lost: ["all"] });
        expect(compare(of("page"), none).lost).toEqual(
          expect.arrayContaining([
            'gone: Nothing leads to /new any more (it was "Add pump")',
            expect.stringMatching(/^gone: No form has the fields of the form "Add a pump"/),
          ]),
        );
      },
      3 * minutes,
    );
  });

describe("the flows that are drafted", () => {
  const formOn = (address: string, title: string, sends: string[]) =>
    ({
      title,
      address,
      shape: address,
      width: 1440,
      chain: [],
      button: "Save",
      labels: [],
      asks: [],
      effect: { sends, keeps: sends.length > 0 ? [] : ["view"], goes: address, says: [] },
      steps: ["Save"],
      said: [],
    }) as unknown as Gathered["submits"][number];
  const pageWith = (address: string, rows: number) =>
    ({
      address,
      shape: address,
      kind: "page",
      width: 1440,
      names: { headings: [address] },
      census: { rows: Array.from({ length: rows }, () => ({})), links: [] },
    }) as unknown as Gathered["places"][number];

  it("are few, of forms that change something, from the longest lists", () => {
    const parts = Array.from({ length: 12 }, (_, at) => `part-${at}`);
    const flows = draftOf({
      submits: [
        formOn("/part-3", "Keep this view", []),
        ...parts.flatMap((one) => [
          formOn(`/${one}`, `Add to ${one}`, [`POST /api/${one}`]),
          formOn(`/${one}`, `Move in ${one}`, [`POST /api/${one}/moves`]),
        ]),
      ],
      places: parts.map((one, at) => pageWith(`/${one}`, at)),
    }).flows;
    expect(flows).toHaveLength(8);
    // Two of a page are two things that people come for, as long as they send something else.
    expect(flows.map((one) => one.start)).toEqual(
      ["8", "8", "9", "9", "10", "10", "11", "11"].map((at) => `/part-${at}`),
    );
    expect(flows.every((one) => one.end.sends)).toBe(true);
  });

  it("have one form of many pages of the same kind", () => {
    const loans = Array.from({ length: 9 }, (_, at) =>
      formOn(`/loans/${at}`, `Loan ${at}`, ["PATCH /api/loans/:one"]),
    );
    const flows = draftOf({
      submits: [
        ...loans,
        ...Array.from({ length: 7 }, (_, at) => formOn(`/p${at}`, `P${at}`, [`POST /api/p${at}`])),
      ],
      places: [],
    }).flows;
    expect(flows.filter((one) => one.start.startsWith("/loans/"))).toHaveLength(1);
  });
});
