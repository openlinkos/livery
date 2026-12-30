import { describe, expect, it } from "vitest";
import { openBrowser } from "../cli/src/browser.ts";
import { explore } from "../cli/src/explore.ts";
import { documentOf } from "./check/pages.ts";
import { served } from "./check/served.ts";

it("opens the same states in the same order, whichever page answers first", async () => {
  const addresses = ["/", "/boats", "/crates/1", "/crates/2", "/crates/3", "/yard"];
  const show = (words: string) =>
    `const it = document.querySelector("dialog"); it.textContent = "${words}"; it.showModal()`;
  const pageAt = (path: string) =>
    documentOf({
      name: path,
      body: `<p>This is ${path}</p>
        <button onclick='${show("What it weighs")}'>Weight</button>
        <button onclick='${show(`Who moved ${path}`)}'>Who</button>
        <dialog aria-label="More"></dialog>`,
    }).replace(
      "<main",
      `<nav>${addresses.map((one) => `<a href="${one}">${one}</a>`).join(" ")}
        <button onclick='${show("Everything there is")}'>All</button></nav><main`,
    );
  const browser = await openBrowser(process.cwd());
  /** The names of what is looked at when the pages answer after these times. */
  const stopsOf = (waits: number[]) =>
    served(
      (path) =>
        new Promise<string>((done) =>
          setTimeout(() => done(pageAt(path)), waits[addresses.indexOf(path)] ?? 0),
        ),
      async (url) => {
        const stops: { name: string; order: number }[] = [];
        const { notLooked, opened } = await explore({
          browser,
          url,
          routes: [],
          look: async ({ name, order }) => void stops.push({ name, order }),
        });
        expect(notLooked).toEqual([]);
        const names = stops.sort((one, other) => one.order - other.order).map((one) => one.name);
        expect(opened).toEqual(names);
        return names;
      },
    );
  try {
    const first = await stopsOf([0, 0, 300, 600, 900, 1200]);
    expect(first).toContain('/, after "All"');
    expect(first.filter((one) => one.endsWith('"All"'))).toHaveLength(1);
    expect(await stopsOf([0, 1200, 900, 600, 300, 0])).toEqual(first);
    expect(await stopsOf([900, 0, 0, 0, 0, 0])).toEqual(first);
  } finally {
    await browser.close();
  }
}, 90_000);

it("takes two addresses that lead to one page for one, also when a time on it has changed", async () => {
  let asked = 0;
  const pageAt = (path: string) =>
    path === "/"
      ? documentOf({
          name: "start",
          body: '<p>Start</p><a href="/old">Old</a> <a href="/older">Older</a> <a href="/new">New</a>',
        })
      : documentOf({
          name: "home",
          body: `<p>Home, since ${++asked} minutes</p><script>if (location.pathname.startsWith("/old")) history.replaceState(null, "", "/home")</script>${path === "/new" ? "<p>And news</p>" : ""}`,
        });
  const browser = await openBrowser(process.cwd());
  try {
    await served(pageAt, async (url) => {
      const { pages } = await explore({ browser, url, routes: [], look: async () => {} });
      expect(pages).toEqual(["/", "/new", "/old"]);
    });
  } finally {
    await browser.close();
  }
}, 60_000);

it("presses a button that has the name of the one that led to it", async () => {
  // "Connect" puts a question in the place of the page, and the answer is sent with "Connect" as well.
  const page = documentOf({
    name: "pump",
    body: `<div id="place"><p>North</p><button>Connect</button> <button>Fold</button></div>
      <script>
        const place = document.querySelector("#place");
        const [connect, fold] = place.querySelectorAll("button");
        connect.onclick = () => {
          place.innerHTML = "<p>With which key?</p><button>Cancel</button> <button>Connect</button>";
          place.lastChild.onclick = () => (place.innerHTML = "<p>Run this</p><button>Copy</button>");
        };
        // It is drawn anew and opens nothing, so the new one is not pressed.
        const turn = (from) => (from.onclick = () => {
          const to = from.cloneNode(true);
          from.replaceWith(to);
          place.querySelector("p").textContent += ".";
          turn(to);
        });
        turn(fold);
      </script>`,
  });
  const browser = await openBrowser(process.cwd());
  try {
    await served(
      (path) => (path === "/" ? page : documentOf({ name: "none", body: "<p>No such page</p>" })),
      async (url) => {
        const { opened } = await explore({
          browser,
          url,
          routes: [],
          phones: false,
          look: async () => {},
        });
        expect(opened).toContain('/, after "Connect", "Connect"');
        expect(opened).toContain('/, after "Fold"');
        expect(opened).not.toContain('/, after "Fold", "Fold"');
      },
    );
  } finally {
    await browser.close();
  }
}, 60_000);

it("opens something on every page before it goes deeper into one, when not everything is opened", async () => {
  // Each page leads to the next one, so the last is found after much of the first was pressed.
  const next: Record<string, string> = { "/": "/boats", "/boats": "/yard", "/yard": "/crew" };
  const kinds = ["Rope", "Sail", "Mast", "Keel"];
  const pageAt = (path: string) =>
    documentOf({
      name: path,
      body: `<p>This is ${path}</p>${next[path] ? `<a href="${next[path]}">Next</a>` : ""}
        <button id="add">Add to ${path}</button><section></section>
        <script>
          const place = document.querySelector("section");
          document.querySelector("#add").onclick = () => {
            place.innerHTML = ${JSON.stringify(kinds.map((one) => `<button>${one} ${path}</button>`).join(""))} + "<p></p>";
            for (const one of place.querySelectorAll("button"))
              one.onclick = () => (place.querySelector("p").textContent = "It is a " + one.textContent);
          };
        </script>`,
    });
  const browser = await openBrowser(process.cwd());
  try {
    await served(pageAt, async (url) => {
      const { opened, notLooked, unpressed } = await explore({
        browser,
        url,
        routes: [],
        most: 12,
        look: async () => {},
      });
      for (const path of ["/", ...Object.values(next)])
        expect(opened).toContain(`${path}, after "Add to ${path}"`);
      // What is left out is said. How many states come with it is not known, so no number is named that would open all.
      expect(notLooked.map((one) => one.why)).toEqual([
        "nothing more is pressed once 12 states are open. --most all presses these and what comes with them",
      ]);
      expect(Object.keys(unpressed).length).toBeGreaterThan(0);
    });
  } finally {
    await browser.close();
  }
}, 60_000);

it("opens what a row leads to that is pressed as a whole, and does not press a row that has a link", async () => {
  const list = documentOf({
    name: "list",
    body: `<table><thead><tr><th scope="col">Quay</th><th scope="col">Boats</th></tr></thead><tbody>
      <tr tabindex="0" data-to="/quays/north"><td>North quay</td><td>4</td></tr>
      <tr style="cursor: pointer" data-to="/quays/south"><td><button>Mark</button></td><td>South quay</td></tr>
      <tr tabindex="0" data-to="/never"><td><a href="/quays/east">East quay</a></td><td>2</td></tr>
      <tr data-to="/never"><td>Nothing is known of the others</td><td></td></tr></tbody></table>
      <script>for (const row of document.querySelectorAll("tr[data-to]"))
        if (row.tabIndex >= 0 || row.style.cursor) row.onclick = () => { location.href = row.dataset.to; };
      document.querySelector("button").onclick = (event) => event.stopPropagation();</script>`,
  });
  const browser = await openBrowser(process.cwd());
  try {
    await served(
      (path) => (path === "/" ? list : documentOf({ name: path, body: `<p>This is ${path}</p>` })),
      async (url) => {
        const { opened } = await explore({
          browser,
          url,
          routes: [],
          phones: false,
          look: async () => {},
        });
        for (const one of ["/quays/north", "/quays/south", "/quays/east"])
          expect(opened).toContain(one);
        expect(opened).not.toContain("/never");
      },
    );
  } finally {
    await browser.close();
  }
}, 60_000);

describe("a control that a page has only the first time", () => {
  /** What is open on the server decides which tab is there first, and only the other one can be narrowed by a time. */
  const sessionsAt = (path: string, isFirst: boolean) =>
    documentOf({
      name: "sessions",
      body:
        isFirst || path.includes("state=ended")
          ? `<p>What has ended</p><button onclick="document.querySelector('dialog').showModal()">Time range</button>
             <dialog aria-label="Time range">From when to when, on ${path}</dialog>`
          : `<p>What is open now, on ${path}</p>`,
    });
  const exploredWith = async (addresses: string[]) => {
    const browser = await openBrowser(process.cwd());
    const asked = new Set<string>();
    const start = documentOf({
      name: "start",
      body: addresses.map((one) => `<a href="${one}">${one}</a>`).join(" "),
    });
    try {
      return await served(
        (path) => {
          if (path === "/") return start;
          if (!path.startsWith("/sessions")) return undefined;
          const isFirst = !asked.has(path);
          asked.add(path);
          return sessionsAt(path, isFirst);
        },
        (url) => explore({ browser, url, routes: [], phones: false, look: async () => {} }),
      );
    } finally {
      await browser.close();
    }
  };

  it("is pressed on another page of the same kind that has it still", async () => {
    const { opened, notLooked } = await exploredWith([
      "/sessions",
      "/sessions?range=24h",
      "/sessions?state=ended",
    ]);
    expect(opened).toContain('/sessions?state=ended, after "Time range"');
    expect(notLooked).toEqual([]);
  }, 60_000);

  it("is named with what somebody has to press by hand, when no page has it", async () => {
    const { notLooked } = await exploredWith(["/sessions", "/sessions?range=24h"]);
    expect(notLooked).toEqual([
      {
        what: '/sessions, after "Time range"',
        why: '"Time range" was not there any more',
        on: "/sessions",
        part: 'after "Time range"',
      },
    ]);
  }, 60_000);
});

/** A dialog that goes as those of the usual libraries do: a frame after its animation has ended. */
const closing = (
  inHead: string,
  end: string,
) => `<!doctype html><html lang="en"><head><title>Days</title>
  <script>${inHead}</script></head><body><main><h1>Days</h1><p id="day">No day</p><button id="open">Choose</button></main>
  <script>
    document.getElementById("open").onclick = () => {
      const box = document.createElement("div");
      box.setAttribute("role", "dialog");
      box.innerHTML = "<p>Which day?</p><button>Monday</button>";
      document.body.append(box);
      box.querySelector("button").onclick = () => {
        document.getElementById("day").textContent = "It is Monday";
        ${end}
      };
    };
  </script></body></html>`;
const isGone = "() => requestAnimationFrame(() => box.remove())";

it.each([
  {
    name: "whose frames come late, as on a machine with much to do",
    page: closing(
      "const real = requestAnimationFrame; const after = (left, work) => real((now) => (left ? after(left - 1, work) : work(now))); window.requestAnimationFrame = (work) => after(15, work);",
      `requestAnimationFrame(${isGone})`,
    ),
  },
  {
    name: "that is taken away when its animation has ended",
    page: closing(
      "",
      `box.animate({ opacity: [1, 0] }, 900).finished.then(() => setTimeout(${isGone}, 40))`,
    ),
  },
])("waits for a dialog $name", async ({ page }) => {
  const browser = await openBrowser(process.cwd());
  try {
    await served(
      (path) => (path === "/" ? page : undefined),
      async (url) => {
        const { opened, notLooked } = await explore({
          browser,
          url,
          routes: [],
          look: async () => {},
        });
        expect(notLooked).toEqual([]);
        expect(opened).toContain('/, after "Choose", "Monday"');
        // A dialog that is still there would count as a new one, and be opened on a phone as well.
        expect(opened).not.toContain('/, after "Choose", "Monday" on a phone');
      },
    );
  } finally {
    await browser.close();
  }
});
