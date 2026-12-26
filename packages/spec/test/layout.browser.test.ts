import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { type layoutProblemKinds, layoutProblems, writeLayoutProblems } from "../dist/layout.js";

beforeEach(() => page.viewport(800, 600));
afterEach(() => {
  document.body.replaceChildren();
});

const show = (html: string) => {
  document.body.innerHTML = html;
  return layoutProblems().map(({ kind }) => kind);
};

const long = "a name that is much longer than its place";
const nowrap = "white-space: nowrap; overflow: hidden; text-overflow: ellipsis";
const over = "position: absolute; top: 0; left: 10px";

/** Pages that are wrong, each in one way. */
const broken: Record<keyof typeof layoutProblemKinds, Record<string, string>> = {
  sideways: {
    "a block wider than the window": `<div style="width: 900px">wide</div>`,
    "a word that does not break": `<p style="font-size: 40px">${"incomprehensible".repeat(6)}</p>`,
  },
  cut: {
    "words cut at the side without a sign": `<div style="width: 60px; overflow: hidden; white-space: nowrap">${long}</div>`,
    "words cut with dots, where nothing shows the rest": `<h1 data-livery="page-header.title" style="width: 60px; ${nowrap}">${long}</h1>`,
    "words cut below": `<div style="height: 20px; width: 60px; overflow: hidden">${long}</div>`,
    "a button cut in half": `<div style="width: 60px; overflow: clip"><button style="width: 90px">Save</button></div>`,
    "a dialog that begins outside the window": `<div role="dialog" style="position: fixed; left: -50px"><p>Remove it?</p></div>`,
  },
  squeezed: {
    "a letter in each line": `<div style="width: 8px; overflow-wrap: anywhere">depot-sync</div>`,
    "a cell with nothing but the dots": `<div style="display: flex; width: 60px"><span data-livery="table.cell" style="width: 12px; ${nowrap}">${long}</span></div>`,
  },
  overlap: {
    "words on words": `<div style="position: relative"><span>Deployed</span><span style="${over}">Alert</span></div>`,
    "a button on a button": `<div style="position: relative"><button>Save all</button><button style="${over}">Close</button></div>`,
    "a button on words": `<div style="position: relative"><span>What happened</span><button style="${over}">Close</button></div>`,
  },
  "empty-end": {
    "a page that goes on for nothing": `<main>The last words<div style="height: 5000px"></div></main>`,
    "what is only spoken, far below": `<main style="height: 200px">The last words</main><div style="position: absolute; top: 9000px; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">12 selected</div>`,
  },
};

describe.each(Object.entries(broken))("%s", (kind, pages) => {
  test.each(Object.entries(pages))("finds %s", (_, html) => {
    expect(show(html)).toContain(kind);
  });
});

/** Pages that look like one of these and are right. */
const right = {
  "a table that moves sideways in its own box": `<div style="overflow-x: auto"><div style="width: 3000px; white-space: nowrap">${long}</div></div>`,
  "a cell that shows the rest when it is pointed at": `<div data-livery="table.cell" style="width: 100px; ${nowrap}">${long}</div>`,
  "words that end in dots before a button": `<div style="display: flex; width: 160px"><span data-livery="save-bar.after" style="width: 80px; ${nowrap}">${long}</span><button>Save</button></div>`,
  "words that are only read out": `<div style="position: relative"><span style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">${long}</span></div>`,
  "a dialog over the page": `<p>What happened</p><div role="dialog" style="position: fixed; top: 0; left: 0">Remove it?</div>`,
  "a head that stays while rows move under it": `<div style="overflow: auto; height: 100px"><div style="position: sticky; top: 0">Name</div><div style="margin-top: -10px">depot-sync</div></div>`,
  "a field with a button in it": `<div style="position: relative; width: 200px"><input style="width: 200px"><button style="position: absolute; right: 0; top: 0">Show</button></div>`,
  "Chinese in a narrow column": `<div style="width: 60px">上海浦东仓库扫描网关</div>`,
  "a long page": `<main>${`<p>${long}</p>`.repeat(100)}</main>`,
  "a list that draws only the rows in view": `<main><div style="overflow: auto; height: 200px"><div style="height: 90000px">the first rows</div></div></main>`,
};

test.each(Object.entries(right))("has nothing to say about %s", (_, html) => {
  expect(show(html)).toEqual([]);
});

test("says where, what and by how much", () => {
  show(
    `<div data-livery="card"><h2 data-livery="card.title" style="width: 60px; ${nowrap}">${long}</h2></div>`,
  );
  expect(writeLayoutProblems(layoutProblems())).toMatch(
    /^- cut: card › card\.title “a name that is much longer than its place”, \d+ px missing at the side$/,
  );
});

test("runs in a page that has nothing but the function", () => {
  // As Playwright sends it.
  const alone = new Function(`return (${layoutProblems.toString()})()`);
  document.body.innerHTML = broken.sideways["a block wider than the window"] ?? "";
  expect(alone()).toHaveLength(1);
});
