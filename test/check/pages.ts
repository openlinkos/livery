import { readFileSync } from "node:fs";
import type { RuleName } from "../../cli/src/rules.ts";

/**
 * Pages for `livery check`. Each bad one has one mistake that somebody planted, and has to be found by that rule and
 * by no other. Each good one looks like a mistake to a careless measurement, and nothing may be found on it.
 */
export interface Page {
  name: string;
  /** What is planted. Nothing on a good page. */
  finds?: RuleName;
  /** Words that the report has to have for it, such as the state in which it is seen. */
  says?: RegExp;
  css?: string;
  body: string;
}

/** An `h1` and one paragraph stand on every page, so that none is empty. */
export const documentOf = ({ name, css = "", body }: Page) => `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${name}</title>
<style>
  :root { color-scheme: light dark; --ink: light-dark(#1a1a1a, #f0f0f0); --soft: light-dark(#5c5c5c, #b0b0b0); --plane: light-dark(#fff, #161616); }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: var(--plane); color: var(--ink); font: 16px/1.5 system-ui, sans-serif; }
  h1 { margin: 0 0 16px; font-size: 24px; overflow-wrap: anywhere; }
  button, input, select { min-height: 40px; padding: 0 14px; border: 1px solid var(--soft); border-radius: 6px; background: var(--plane); color: var(--ink); font: inherit; }
  a { color: light-dark(#0b57d0, #a8c7fa); }
  :focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  [hidden] { display: none !important; }
  ${css}
</style>
<main class="${name}"><h1>Orders</h1><p>What was ordered this week.</p>
${body}
</main>`;

/**
 * A font that pages ask for. The server hands it out at once, as one on the same machine does. For one address it
 * answers with a page, as many servers do for every address that they do not know.
 */
export const fileOf = (path: string) =>
  path === "/late.woff2"
    ? readFileSync("styles/docket/fonts/archivo-latin.woff2")
    : path === "/a-page.woff2"
      ? "<!doctype html><title>Orders</title>"
      : undefined;
/** A font with the name of one of the style, from these addresses, and the words of the page in it. */
const geist = (src: string, more = "") =>
  `@font-face { font-family: "Geist"; src: ${src}; font-display: swap; ${more} } body { font-family: "Geist", system-ui, sans-serif; }`;
const late =
  '@font-face { font-family: Late; src: url("/late.woff2") format("woff2"); font-display: swap; }';
const words = "Three crates of rope and a box of tape for the boat in the yard. ".repeat(5);

/** A button that lets the page fill the screen. Something stands there only as long as it does. */
const fillsTheScreen = `<button onclick="document.documentElement.requestFullscreen()">Full screen</button>
  <p id="all" hidden>Everything that is in the yard</p>
  <script>document.addEventListener("fullscreenchange", () => { document.getElementById("all").hidden = !document.fullscreenElement; })</script>`;

/** A table with an icon, and what a style does to find out whether its columns have room beside each other. */
const measured = {
  css: ".tight :is(tbody, tr, th, td) { display: block; } .tight td { height: 40px; }",
  body: `<table class="tight" id="lines"><tbody><tr><th scope="row">Rope</th><td>12 metres</td><td><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 8h12v4h-12z" fill="currentColor"/></svg></td></tr></tbody></table><script>function measure() { const it = document.getElementById("lines"); it.classList.remove("tight"); it.offsetWidth; it.classList.add("tight"); }</script>`,
};

/** Shows one thing and hides it again. */
const toggles = (id: string) =>
  `onclick="const it = document.getElementById('${id}'); it.hidden = !it.hidden; this.setAttribute('aria-expanded', !it.hidden)"`;

export const bad: Page[] = [
  {
    // Only the window that fills the screen has it, and only when that screen is a small one.
    name: "fills-the-screen-and-goes-past-it",
    finds: "overflow",
    says: /360 to 640px/,
    css: "#all { width: 660px; }",
    body: fillsTheScreen,
  },
  {
    name: "faint",
    finds: "contrast",
    says: /2\.\d+:1, #9a9a9a on #ffffff/,
    css: ".hint { color: #9a9a9a; background: #fff; }",
    body: '<p class="hint">Sent on Tuesday</p>',
  },
  {
    name: "faint-in-the-dark",
    finds: "contrast",
    says: /, dark\n/,
    css: ".hint { color: light-dark(#444, #555); }",
    body: '<p class="hint">Sent on Tuesday</p>',
  },
  {
    name: "faint-on-a-picture",
    finds: "contrast",
    says: /where its ground is worst/,
    css: ".cover { padding: 20px; background: linear-gradient(90deg, #111, #ddd); color: #fff; }",
    body: '<p class="cover">A long line of white words that runs from the dark end to the light one</p>',
  },
  {
    name: "faint-placeholder",
    finds: "contrast",
    says: /the placeholder/,
    css: ".find::placeholder { color: light-dark(#c4c4c4, #555); opacity: 1; }",
    body: '<input class="find" aria-label="Search" placeholder="Search orders">',
  },
  {
    name: "faint-in-a-menu",
    finds: "contrast",
    says: /after "More"/,
    css: ".menu { position: absolute; padding: 8px; background: #fff; border: 1px solid #777; } .off { color: #aaa; background: none; border: 0; }",
    body: `<button aria-haspopup="menu" aria-expanded="false" ${toggles("menu")}>More</button>
      <div id="menu" class="menu" role="menu" hidden><button class="off" role="menuitem">Export</button></div>`,
  },
  {
    name: "faint-in-a-dialog",
    finds: "contrast",
    says: /after "Remove"/,
    css: "dialog { background: var(--plane); color: var(--ink); } .loss { color: light-dark(#b0b0b0, #555); }",
    body: `<button onclick="document.querySelector('dialog').showModal()">Remove</button>
      <dialog aria-label="Remove the order"><p class="loss">It cannot be brought back.</p><form method="dialog"><button>Keep</button></form></dialog>`,
  },
  {
    name: "faint-under-the-pointer",
    finds: "contrast-hover",
    css: ".send { background: #eee; color: #222; } .send:hover { background: #555; }",
    body: '<button class="send">Send</button>',
  },
  {
    name: "faint-row-under-the-pointer",
    finds: "contrast-hover",
    css: "li { padding: 8px; } li:hover { background: #888; } .when { color: light-dark(#555, #bbb); }",
    body: '<ul><li>Rope <span class="when">Tuesday</span></li><li>Tape <span class="when">Friday</span></li></ul>',
  },
  {
    name: "faint-on-a-ground-that-grows",
    finds: "contrast-hover",
    css: ".go { background: linear-gradient(#777, #777) 0 0 / 0 100% no-repeat; } .go:hover { background-size: 100% 100%; }",
    body: '<button class="go">Go on</button>',
  },
  {
    name: "faint-under-the-pointer-on-one-plane",
    finds: "contrast-hover",
    says: /#222222 on #b25539/,
    css: ".again { border: 0; background: none; color: #222; } .again:hover { background: rgb(0 0 0 / 0.3); } .again:focus-visible { outline-color: #111; } .calm { background: #fff; } .alarm { background: #ff7a52; } .row { padding: 12px; }",
    body: ["calm", "alarm"]
      .map(
        (one) =>
          `<section class="${one}"><div class="row"><button class="again">Try again</button></div></section>`,
      )
      .join(""),
  },
  {
    name: "faint-under-the-pointer-far-down",
    finds: "contrast-hover",
    css: ".send { margin-top: 1600px; background: #eee; color: #222; } .send:hover { background: #555; }",
    body: '<button class="send">Send</button>',
  },
  {
    name: "faint-word-in-one-row-under-the-pointer",
    finds: "contrast-hover",
    css: "li { padding: 8px; } li:hover { background: light-dark(#aaa, #555); } .late { color: light-dark(#8f1d1d, #f08a7a); }",
    body: '<ul><li>Rope <span>Tuesday</span></li><li>Tape <span class="late">Friday</span></li></ul>',
  },
  {
    name: "faint-with-the-focus",
    finds: "contrast-focus",
    css: ".next { background: #fff; color: #111; } .next:focus { color: #bbb; }",
    body: '<button class="next">Next</button>',
  },
  {
    name: "cut",
    finds: "truncated",
    css: ".who { width: 90px; overflow: hidden; white-space: nowrap; }",
    body: '<div class="who">Hughes and Son, Skerrow</div>',
  },
  {
    name: "cut-at-its-height",
    finds: "truncated",
    css: ".note { width: 200px; height: 30px; overflow: hidden; }",
    body: '<div class="note">Three crates of rope and a box of tape for the boat in the yard</div>',
  },
  {
    name: "cut-in-the-middle",
    finds: "truncated",
    says: /7\d\d to \d+px/,
    css: ".who { width: 300px; overflow: hidden; white-space: nowrap; } @media (min-width: 700px) and (max-width: 900px) { .who { width: 80px; } }",
    body: '<div class="who">Hughes and Son, Skerrow</div>',
  },
  {
    name: "cut-at-the-edge-of-its-plane",
    finds: "truncated",
    says: /of its width are seen/,
    css: ".steps { display: grid; grid-template-columns: 70px 90px; } .steps div { clip-path: inset(0px 0% 0px 0px); padding: 12px; background: light-dark(#dce8e6, #243331); }",
    body: '<div class="steps"><div>Approved</div><div>Sent</div></div>',
  },
  {
    name: "under-the-next-plane",
    finds: "truncated",
    says: /of its width lie under div/,
    css: ".figures { display: grid; grid-template-columns: repeat(3, 90px); white-space: nowrap; } .figures div { padding: 12px; background: light-dark(#dce8e6, #243331); } .figures div:nth-child(2) { background: light-dark(#c4d8d5, #2f4340); }",
    body: '<div class="figures"><div>2,892 kilowatts</div><div>2,323 l</div><div>20 GB</div></div>',
  },
  {
    name: "under-the-next-plane-far-down",
    finds: "truncated",
    says: /of its width lie under div/,
    css: ".figures { display: grid; grid-template-columns: repeat(3, 90px); margin-top: 1500px; white-space: nowrap; } .figures div { padding: 12px; background: light-dark(#dce8e6, #243331); } .figures div:nth-child(2) { background: light-dark(#c4d8d5, #2f4340); }",
    body: '<div class="figures"><div>2,892 kilowatts</div><div>2,323 l</div><div>20 GB</div></div>',
  },
  {
    name: "under-the-plane-below",
    finds: "truncated",
    says: /of its height lie under div/,
    css: ".steps { display: grid; grid-template-rows: 34px 34px; width: 180px; } .steps div { padding: 5px 12px; background: light-dark(#dce8e6, #243331); } .steps div + div { background: light-dark(#c4d8d5, #2f4340); }",
    body: '<div class="steps"><div>Three crates of rope for the boat</div><div>Sent</div></div>',
  },
  {
    name: "long",
    finds: "long-name",
    css: "table { width: 100%; table-layout: fixed; } td { overflow: hidden; white-space: nowrap; }",
    body: `<table><tbody>${["Rope", "Tape", "Nails", "Paint", "Glue"].map((one) => `<tr><td><a href="#${one}">${one}</a></td><td>12</td></tr>`).join("")}</tbody></table>`,
  },
  {
    name: "long-in-a-span",
    finds: "long-name",
    css: "table { width: 100%; table-layout: fixed; } td { overflow: hidden; white-space: nowrap; }",
    body: `<table><tbody>${["Rope", "Tape", "Nails", "Paint", "Glue"].map((one) => `<tr><td><a href="#${one}"><i aria-hidden="true">${one[0]}</i> <span>${one}</span></a></td><td>12</td></tr>`).join("")}</tbody></table>`,
  },
  {
    name: "long-in-a-row-that-is-pressed",
    finds: "long-name",
    css: "ul { padding: 0; list-style: none; } li button { display: flex; gap: 12px; width: 100%; white-space: nowrap; } li b { flex: 1; overflow: hidden; text-align: left; }",
    body: `<ul>${["Rope", "Tape", "Nails", "Paint", "Glue"].map((one) => `<li><button><i>12</i><b>${one}</b></button></li>`).join("")}</ul>`,
  },
  {
    // The address of an object, so its title is a name.
    name: "boats/skerry-light",
    finds: "long-name",
    css: "h1 { white-space: nowrap; overflow: hidden; }",
    body: "<p>She lies in the yard.</p>",
  },
  {
    name: "words-on-words",
    finds: "overlap",
    css: ".pair { position: relative; height: 40px; } .pair p { position: absolute; margin: 0; } .late { left: 30px; top: 4px; }",
    body: '<div class="pair"><p>Late loans</p><p class="late">Reports</p></div>',
  },
  {
    // The message goes before a slow machine has looked at all widths. The page makes every machine slow.
    name: "cut-in-a-message-that-goes",
    finds: "truncated",
    says: /after "Save" {2}360 to 1440px/,
    css: ".said { width: 60px; overflow: hidden; white-space: nowrap; }",
    body: `<button onclick="const it = document.getElementById('said'); it.hidden = false; setTimeout(() => { it.hidden = true; }, 510)">Save</button><p id="said" class="said" hidden>The order was saved</p><script>addEventListener("resize", () => { const end = performance.now() + 60; while (performance.now() < end); })</script>`,
  },
  {
    name: "words-on-words-later",
    finds: "overlap",
    says: /after "Show the note"/,
    css: ".pair { position: relative; height: 60px; } .pair p { position: absolute; margin: 0; } #note { top: 8px; }",
    body: `<button aria-expanded="false" ${toggles("note")}>Show the note</button><div class="pair"><p>Due on Friday</p><p id="note" hidden>By lorry</p></div>`,
  },
  {
    name: "button-on-button",
    finds: "overlap",
    css: ".bar { position: relative; height: 50px; } .bar button { position: absolute; width: 44px; } .bar button + button { left: 26px; }",
    body: '<div class="bar"><button aria-label="Back">‹</button><button aria-label="On">›</button></div>',
  },
  {
    name: "wide",
    finds: "overflow",
    css: ".plan { min-width: 700px; height: 40px; background: light-dark(#ddd, #444); }",
    body: '<div class="plan"></div>',
  },
  {
    name: "wide-by-a-little",
    finds: "overflow",
    says: /goes 2px past the window/,
    css: ".plan { width: calc(100% + 25.6px); height: 40px; background: light-dark(#ddd, #444); }",
    body: '<div class="plan"></div>',
  },
  {
    name: "wide-in-the-middle",
    finds: "overflow",
    says: /8\d\dpx/,
    css: "@media (min-width: 800px) and (max-width: 900px) { .plan { width: 1000px; } } .plan { height: 40px; background: light-dark(#ddd, #444); }",
    body: '<div class="plan"></div>',
  },
  {
    name: "in-the-column-of-a-list",
    finds: "squeezed",
    says: /1040 to 1440px.*in a window of 400 has 220px/s,
    css: `main { display: grid; grid-template-columns: 220px 1fr; } main > * { grid-column: 1; } input { width: 100%; } @media (max-width: 1000px) { main { display: block; } }`,
    body: '<label>Item <input value="Rope"></label><label>Amount <input value="12"></label><label>Boat <input value="Skerry Light"></label>',
  },
  {
    name: "lonely",
    finds: "uneven-row",
    says: /rows of 5 and 1/,
    css: ".figures { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; } .figures div { padding: 12px 4px; border: 1px solid var(--soft); } @media (max-width: 700px) { .figures { grid-template-columns: 1fr; } }",
    body: `<div class="figures">${[12, 8, 40, 3, 7, 21].map((one) => `<div>${one} sent</div>`).join("")}</div>`,
  },
  {
    name: "fewer-bars",
    finds: "chart-marks",
    says: /10 marks are drawn/,
    css: ".bars { display: flex; gap: 3px; align-items: end; height: 60px; } .bars i { width: 8px; height: 40px; background: light-dark(#246, #8ac); }",
    body: `<section><h2>Last 14 days</h2><div class="bars" role="img" aria-label="Orders for each day">${"<i></i>".repeat(10)}</div></section>`,
  },
  {
    name: "fewer-bars-than-values",
    finds: "chart-marks",
    says: /9 marks are drawn for 12 values/,
    css: ".bars { display: flex; gap: 3px; align-items: end; height: 60px; } .bars i { width: 8px; height: 40px; background: light-dark(#246, #8ac); }",
    body: `<div class="bars" data-values="12" role="img" aria-label="Orders">${"<i></i>".repeat(9)}</div>`,
  },
  {
    name: "same-grey",
    finds: "grey-neighbours",
    css: ".share { display: flex; height: 20px; } .share i { width: 90px; } .share i:first-child { background: #c0392b; } .share i:last-child { background: #2e7d32; }",
    body: '<div class="share" role="img" aria-label="Nine late, nine sent"><i></i><i></i></div>',
  },
  {
    name: "no-ring",
    finds: "focus-style",
    says: /No pixel changes/,
    css: ".plain:focus-visible { outline: none; }",
    body: '<button class="plain">Save</button>',
  },
  {
    name: "pale-ring",
    finds: "focus-style",
    css: ".plain:focus-visible { outline: 2px solid light-dark(#eee, #222); }",
    body: '<button class="plain">Save</button>',
  },
  {
    name: "ring-lost-on-one-plane",
    finds: "focus-style",
    css: ".plain { border: 0; } .plain:focus-visible { outline: 3px solid #1a1a1a; } .light { background: #fff; } .night { background: #222; } .row { padding: 12px; }",
    body: ["light", "night"]
      .map(
        (one) =>
          `<section class="${one}"><div class="row"><button class="plain">Save</button></div></section>`,
      )
      .join(""),
  },
  {
    name: "ring-cut-off",
    finds: "focus-style",
    css: ".tight { width: max-content; overflow: hidden; } .tight button { border: 0; }",
    body: '<div class="tight"><button>Save</button></div>',
  },
  {
    name: "behind-the-bar",
    finds: "focus-covered",
    css: ".foot { position: sticky; bottom: 0; padding: 14px; background: var(--plane); border-top: 1px solid var(--soft); } .line { margin: 0 0 60px; }",
    body: `${Array.from({ length: 24 }, (_, at) => `<p class="line"><button>Order ${at + 1}</button></p>`).join("")}<div class="foot">24 orders</div>`,
  },
  {
    name: "behind-the-bar-in-a-dialog",
    finds: "focus-covered",
    says: /after "Choose"/,
    css: "dialog { height: 420px; padding: 0 20px; overflow: auto; background: var(--plane); color: var(--ink); } dialog .foot { position: sticky; bottom: 0; padding: 14px 0; background: var(--plane); } .line { margin: 0 0 40px; }",
    body: `<button onclick="document.querySelector('dialog').showModal()">Choose</button>
      <dialog aria-label="Crates">${Array.from({ length: 16 }, (_, at) => `<p class="line"><button>Crate ${at + 1}</button></p>`).join("")}<div class="foot">Sixteen crates</div></dialog>`,
  },
  {
    name: "behind-the-foot-of-a-dialog",
    finds: "focus-covered",
    says: /after "Choose"/,
    css: "dialog { height: 420px; padding: 0; overflow: hidden; background: var(--plane); color: var(--ink); } .all { height: 100%; padding: 0 20px; overflow: auto; } dialog .foot { position: absolute; inset: auto 0 0; padding: 20px; background: var(--plane); } .line { margin: 0 0 40px; }",
    body: `<button onclick="document.querySelector('dialog').showModal()">Choose</button>
      <dialog aria-label="Crates"><div class="all">${Array.from({ length: 16 }, (_, at) => `<p class="line"><button>Crate ${at + 1}</button></p>`).join("")}</div><div class="foot">Sixteen crates</div></dialog>`,
  },
  {
    name: "small",
    finds: "target-size",
    css: ".signs { display: flex; gap: 2px; } .signs button { width: 16px; min-height: 16px; height: 16px; padding: 0; font-size: 12px; line-height: 1; }",
    body: '<div class="signs"><button aria-label="Up">+</button><button aria-label="Down">-</button></div>',
  },
  {
    name: "low-on-a-phone",
    finds: "target-size",
    says: /on a phone/,
    css: ".low { min-height: 26px; height: 26px; }",
    body: '<button class="low">Send the order</button>',
  },
  {
    name: "pointer-only",
    finds: "keyboard",
    css: ".card { padding: 12px; border: 1px solid var(--soft); cursor: pointer; }",
    body: `<div class="card" onclick="document.title = 'open'">Rope, 12 metres</div>`,
  },
  {
    name: "no-name",
    finds: "nameless",
    body: '<button class="sign"><svg width="16" height="16" aria-hidden="true"><path d="M2 8h12" stroke="currentColor" stroke-width="2"/></svg></button>',
  },
  {
    name: "moves",
    finds: "shift",
    says: /390 to 1440px/,
    css: ".come { height: 180px; background: light-dark(#eee, #333); }",
    body: `<div id="place"></div><p>Everything else</p><script>setTimeout(() => document.getElementById("place").classList.add("come"), 300)</script>`,
  },
  {
    // Only the page can say what came, and without it nobody knows where to look.
    name: "moves-when-something-comes",
    finds: "shift",
    says: /moved by \d+px while the page was loading, when div\.note "Paid yesterday" came/,
    css: ".note { height: 180px; }",
    body: `<div id="above"></div><p>Everything else</p><script>setTimeout(() => { document.getElementById("above").innerHTML = '<div class="note">Paid yesterday</div>'; }, 300)</script>`,
  },
  {
    // A table is measured in the same picture. Its icon stays where it is, and must not hide the one that moves.
    name: "moves-an-icon-beside-a-table-that-is-measured",
    finds: "shift",
    says: /\n {3}svg\.pushed\n {3}Measured: It moved by 160px while the page was loading, when b "Late" came/,
    css: `.row { display: flex; height: 20px; } .row b { width: 160px; } ${measured.css}`,
    body: `<p class="row" id="row"><svg class="pushed" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 8h12v4h-12z" fill="currentColor"/></svg></p>${measured.body}<script>setTimeout(() => { document.getElementById("row").insertAdjacentHTML("afterbegin", "<b>Late</b>"); measure(); }, 300)</script>`,
  },
  {
    name: "a-sentence-in-a-mark",
    finds: "overflow",
    says: /because span\.mark keeps its words in one line/,
    css: ".mark { display: inline-flex; padding: 4px 8px; background: light-dark(#ddd, #333); white-space: nowrap; }",
    body: '<p><span class="mark">The machine has refused the certificate, so look at the account first</span></p>',
  },
  {
    name: "moves-when-the-font-comes",
    finds: "shift",
    says: /390 to 1440px/,
    css: `${late} .long { width: 600px; max-width: 100%; font: 20px/1.6 Late, monospace; }`,
    body: `<p class="long">${words}</p><p>Everything else</p>`,
  },
  {
    // The font is no excuse for what comes after it. What moves within a fifth of a second after it is forgiven, so
    // this comes later. It came whenever the server had answered before, and on a busy machine that was too early.
    name: "moves-although-the-font-is-there",
    finds: "shift",
    says: /390 to 1440px/,
    css: `${late} .long { font: 20px/1.6 Late, monospace; }`,
    body: `<link rel="preload" href="/late.woff2" as="font" type="font/woff2" crossorigin><div id="late"></div><p class="long">Everything else</p><script>document.fonts.load("20px Late").then(() => setTimeout(() => { document.getElementById("late").innerHTML = '<p style="height: 180px">What the server says</p>'; }, 300))</script>`,
  },
  {
    // What comes long after the answer to a press is not part of it.
    name: "moves-after-the-answer",
    finds: "shift",
    says: /after "Call"/,
    css: "#slow { height: 180px; }",
    body: `<button onclick="document.title = 'Called'; document.getElementById('said3').textContent = 'Calling the boat'; const until = performance.now() + 900; const ask = () => fetch('/').finally(() => { if (performance.now() < until) ask(); else document.getElementById('slow').hidden = false; }); ask()">Call</button><p id="said3">Nobody was called</p><div id="slow" hidden>Answered on channel 5</div><p>Everything else</p>`,
  },
  {
    name: "two-main",
    finds: "main-action",
    css: ".ledger-button { background: light-dark(#111, #eee); color: light-dark(#fff, #111); }",
    body: '<button class="ledger-button" data-kind="main">Add order</button> <button class="ledger-button" data-kind="main">Send all</button>',
  },
  {
    name: "breaks",
    finds: "page-error",
    says: /orders is not defined/,
    body: "<script>orders.map(String)</script>",
  },
  {
    name: "a-font-that-the-server-does-not-send",
    finds: "font-missing",
    says: /Geist, a font of Ledger\n.*\/geist-latin\.woff2 got 404\./,
    css: geist('url("/geist-latin.woff2") format("woff2")'),
    body: "<p>Twelve metres of rope</p>",
  },
  {
    name: "a-font-for-which-a-page-comes",
    finds: "font-missing",
    says: /\/a-page\.woff2 got 200 with a page in place of the file\./,
    css: geist('url("/a-page.woff2") format("woff2")'),
    body: "<p>Twelve metres of rope</p>",
  },
  {
    name: "a-font-that-no-style-sheet-brings",
    finds: "font-missing",
    says: /Geist Mono, a font of Ledger\n.*declares it with `@font-face`/,
    css: 'code { font-family: "Geist Mono", monospace; }',
    body: "<p>Sent as <code>rope-12</code></p>",
  },
  {
    name: "a-style-sheet-and-a-script-that-do-not-come",
    finds: "file-missing",
    says: /scripts and style sheets\n.*\/gone\.css and \/gone\.js got 404\./,
    body: '<link rel="stylesheet" href="/gone.css"><script src="/gone.js"></script>',
  },
];

export const good: Page[] = [
  {
    // Nothing on the page needs it, so the browser does not ask for it.
    name: "a-font-for-other-letters",
    css: geist('url("/cyrillic.woff2") format("woff2")', "unicode-range: U+0400-04FF;"),
    body: "<p>Twelve metres of rope</p>",
  },
  {
    name: "a-font-with-a-second-file",
    css: geist('url("/new.woff3") format("woff2"), url("/late.woff2") format("woff2")'),
    body: "<p>Twelve metres of rope</p>",
  },
  {
    // What stands in for a font is a font of the system, and not every system has it.
    name: "a-font-of-another-system",
    css: '@font-face { font-family: "Stand-in"; src: local("A font that nobody has"); } body { font-family: "Stand-in", system-ui; }',
    body: "<p>Twelve metres of rope</p>",
  },
  {
    // What another server does not send is not in the hands of the project.
    name: "a-script-of-another-server",
    body: '<script async src="http://127.0.0.1:9/count.js"></script>',
  },
  {
    // The box moves, and everything in it is new. Nobody has seen anything move.
    name: "another-page-takes-the-place-of-the-first",
    css: ".wait { margin-top: 90px; }",
    body: `<div id="all"><p class="wait">One moment</p></div><script>setTimeout(() => { document.getElementById("all").innerHTML = '<div><p style="height: 200px">Three crates of rope</p><p>Two of tape</p></div>'; }, 300)</script>`,
  },
  {
    // The boxes in the table are made anew and stand where they stood. The browser says that the icon has come from
    // the corner of the window.
    name: "an-icon-in-a-table-that-is-measured",
    css: measured.css,
    body: `${measured.body}<script>setTimeout(measure, 300)</script>`,
  },
  {
    // The ground of a neighbour that comes only under the pointer covers nothing.
    name: "a-count-over-the-edge-of-its-neighbour",
    css: ".bar { display: flex; } .bar a { position: relative; width: 90px; padding-left: 24px; height: 48px; background: linear-gradient(#888, #888) 0 0 / 0 100% no-repeat; } .bar b { position: absolute; left: 80px; top: 0; padding: 0 4px; }",
    body: '<nav class="bar" aria-label="Areas"><a href="/">Boats<b>12</b></a><a href="/">Crews</a></nav>',
  },
  {
    name: "rows-with-a-word-of-the-project-and-a-link",
    css: "td { white-space: nowrap; }",
    body: '<table><thead><tr><th scope="col">Kind</th><th scope="col">Many</th><th scope="col">More</th></tr></thead><tbody><tr><th scope="row">Orders</th><td>12</td><td><a href="/">Show all</a></td></tr></tbody></table>',
  },
  {
    name: "cut-with-a-sign",
    css: ".who { width: 90px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; } .lines { display: -webkit-box; width: 160px; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; } .fades { width: 90px; overflow: hidden; white-space: nowrap; mask-image: linear-gradient(90deg, #000 70%, transparent); }",
    body: '<div class="who">Hughes and Son, Skerrow</div><div class="lines">Three crates of rope and a box of tape for the boat in the yard</div><div class="fades">Hughes and Son, Skerrow</div>',
  },
  {
    name: "wide-by-less-than-a-pixel",
    css: ".plan { width: calc(100% + 24.4px); height: 40px; background: light-dark(#ddd, #444); }",
    body: '<div class="plan"></div>',
  },
  {
    name: "scrolls-in-its-box",
    css: ".box { overflow-x: auto; } td { padding: 4px 20px; white-space: nowrap; }",
    body: `<div class="box" tabindex="0" role="region" aria-label="Orders"><table><tbody>${["Rope", "Tape", "Nails", "Paint"].map((one) => `<tr><td><a href="#${one}">${one}</a></td>${"<td>Twelve metres of it</td>".repeat(9)}</tr>`).join("")}</tbody></table></div>`,
  },
  {
    name: "menu-over-words",
    css: ".menu { position: absolute; display: grid; padding: 8px; background: var(--plane); border: 1px solid var(--soft); } .menu button { border: 0; }",
    body: `<button aria-haspopup="menu" aria-expanded="false" ${toggles("over")}>More</button>
      <div id="over" class="menu" role="menu" hidden><button role="menuitem">Export the list</button><button role="menuitem">Print the list</button></div>
      <p>Rope, tape and nails</p><p><button>Open the rope</button></p>`,
  },
  {
    name: "signs-on-each-other",
    css: ".people { display: flex; } .people i { display: grid; place-items: center; width: 40px; height: 40px; border: 2px solid var(--plane); border-radius: 50%; background: light-dark(#dce8e6, #243331); font-style: normal; } .people i + i { margin-left: -8px; }",
    body: '<div class="people"><i>AO</i><i>BF</i><i>TK</i></div>',
  },
  {
    name: "bar-over-words",
    css: ".foot { position: fixed; inset: auto 0 0; padding: 14px 24px; background: var(--plane); border-top: 1px solid var(--soft); } .line { margin: 0 0 13px; }",
    body: `${Array.from({ length: 40 }, (_, at) => `<p class="line">${at + 1} metres of rope</p>`).join("")}<div class="foot">Forty lines</div>`,
  },
  {
    name: "sheet-over-list",
    css: ".under { height: 200px; } .sheet { position: absolute; inset: 60px 0 auto; min-height: 240px; padding: 20px; background: var(--plane); }",
    body: '<div class="under" inert><p><button>Rope</button></p><p>Twelve metres</p></div><p>In the yard</p><div class="sheet"><p><button>Tape</button></p><p>Six rolls</p></div>',
  },
  {
    name: "menu-below-the-window",
    css: ".place { position: absolute; top: 1500px; } .list { padding: 8px; background: var(--plane); border: 1px solid var(--soft); } .far { margin-top: 1400px; }",
    body: '<p class="far">Rope, tape and nails</p><p>Twelve metres</p><p>Six rolls</p><div class="place"><div class="list"><p>Everything</p><p>Only what is late</p></div></div>',
  },
  {
    name: "line-that-grows",
    css: ".go { background: linear-gradient(var(--ink), var(--ink)) 0 100% / 0 3px no-repeat; color: var(--ink); font-size: 32px; font-weight: 700; } .go:hover { background-size: 100% 3px; }",
    body: '<a class="go" href="#on">Everything that was sent</a>',
  },
  {
    name: "scrolls-under-a-bar",
    css: ".top { position: sticky; top: 0; padding: 10px; background: var(--plane); } html { scroll-padding: 70px 0 90px; } .foot { position: sticky; bottom: 0; padding: 14px; background: var(--plane); } .line { margin: 0 0 60px; }",
    body: `<div class="top"><button>Filter</button></div>${Array.from({ length: 24 }, (_, at) => `<p class="line"><button>Order ${at + 1}</button></p>`).join("")}<div class="foot"><button>Save</button></div>`,
  },
  {
    name: "menu-far-down",
    css: ".menu { position: absolute; padding: 8px; background: var(--plane); border: 1px solid var(--soft); } .menu button { border: 0; } .more { margin-top: 1500px; }",
    body: `<button class="more" aria-haspopup="menu" aria-expanded="false" ${toggles("down")}>More</button>
      <div id="down" class="menu" role="menu" hidden><button role="menuitem">Export the list</button></div>`,
  },
  {
    name: "scrolls-in-a-dialog",
    css: "dialog { height: 420px; padding: 0 20px; overflow: auto; scroll-padding: 10px 0 80px; background: var(--plane); color: var(--ink); } dialog .foot { position: sticky; bottom: 0; padding: 14px 0; background: var(--plane); } .line { margin: 0 0 40px; }",
    body: `<button onclick="document.querySelector('dialog').showModal()">Choose</button>
      <dialog aria-label="Crates">${Array.from({ length: 16 }, (_, at) => `<p class="line"><button>Crate ${at + 1}</button></p>`).join("")}<div class="foot"><button>Take them</button></div></dialog>`,
  },
  {
    name: "scrolls-inside",
    css: ".head { height: 60px; } .inner { height: 400px; overflow: auto; } .inner p { margin: 0 0 30px; }",
    body: `<div class="head"><button>Add order</button></div><div class="inner" tabindex="0" role="region" aria-label="Orders">${Array.from({ length: 24 }, (_, at) => `<p><button>Order ${at + 1}</button></p>`).join("")}</div>`,
  },
  {
    name: "small-in-a-text",
    css: "p a { font-size: 13px; }",
    body: '<p>The rope is in <a href="#yard">the yard</a>, and the tape is in <a href="#shed">the shed</a> beside it.</p>',
  },
  {
    name: "small-with-room",
    css: ".sign { position: relative; width: 16px; min-height: 16px; height: 16px; padding: 0; border: 0; line-height: 1; } .sign::after { position: absolute; inset: -12px; content: ''; }",
    body: '<button class="sign" aria-label="Close">×</button><p>Three crates</p>',
  },
  {
    name: "box-with-a-label",
    css: "label { display: flex; gap: 8px; align-items: center; min-height: 40px; } input[type=checkbox] { width: 16px; min-height: 16px; height: 16px; padding: 0; }",
    body: '<label><input type="checkbox"> Only what is late</label><label><input type="checkbox"> Only what is sent</label>',
  },
  {
    name: "off",
    css: ":disabled { color: #999; }",
    body: "<button disabled>Send</button>",
  },
  {
    name: "loud-on-a-picture",
    css: ".cover { padding: 20px; background: linear-gradient(90deg, #111, #333); color: #fff; }",
    body: '<p class="cover">White words on a ground that is dark from one end to the other</p>',
  },
  {
    name: "only-for-ears",
    css: ".ears { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; color: #eee; }",
    body: '<p>12 <span class="ears">orders that were sent this week</span></p>',
  },
  {
    name: "even-rows",
    css: ".figures { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; } .figures div { padding: 12px 4px; border: 1px solid var(--soft); } @media (max-width: 1100px) { .figures { grid-template-columns: repeat(3, 1fr); } } @media (max-width: 500px) { .figures { grid-template-columns: repeat(2, 1fr); } }",
    body: `<div class="figures">${[12, 8, 40, 3, 7, 21].map((one) => `<div>${one} sent</div>`).join("")}</div>`,
  },
  {
    name: "card-in-the-middle",
    css: "body { display: grid; place-items: center; min-height: 100vh; } main { width: min(100%, 320px); padding: 20px; border: 1px solid var(--soft); } input, .send { width: 100%; margin-bottom: 12px; }",
    body: '<label>Email <input type="email"></label><label>Password <input type="password"></label><button class="send">Sign in</button>',
  },
  {
    name: "narrow-form-at-the-edge",
    css: "main { max-width: 480px; } .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; } input { width: 100%; } @media (max-width: 600px) { .pair { grid-template-columns: 1fr; } }",
    body: '<label>Street <input></label><div class="pair"><label>Code <input></label><label>Place <input></label><label>Door <input></label><label>Bell <input></label></div>',
  },
  {
    name: "columns-over-the-window",
    css: "main { display: grid; grid-template-columns: repeat(6, 1fr); gap: 20px; } main > * { margin: 0; } @media (max-width: 1000px) { main { display: block; } }",
    body: "<p>Three crates of rope for the boat</p><p>A box of tape for the boat</p><p>Twelve metres of rope for the yard</p><p>Six rolls of tape for the shed</p>",
  },
  {
    name: "tags-in-rows",
    css: ".tags { display: flex; flex-wrap: wrap; gap: 6px; width: 260px; } .tags span { padding: 2px 8px; border: 1px solid var(--soft); }",
    body: `<div class="tags">${["Rope 1", "Tape 22", "Nails 3", "Paint 41", "Glue 5"].map((one) => `<span>${one}</span>`).join("")}</div>`,
  },
  {
    name: "all-bars",
    css: ".bars { display: flex; gap: 3px; align-items: end; height: 60px; } .bars i { width: 8px; height: 40px; background: light-dark(#246, #8ac); }",
    body: `<section><h2>Last 14 days</h2><div class="bars" role="img" aria-label="Orders for each day">${"<i></i>".repeat(14)}</div></section>`,
  },
  {
    name: "two-hours-a-bar",
    css: ".bars { display: flex; gap: 3px; align-items: end; height: 60px; } .bars i { width: 8px; height: 40px; background: light-dark(#246, #8ac); }",
    body: `<section><h2>Last 24 hours</h2><div class="bars" role="img" aria-label="Orders for every two hours">${"<i></i>".repeat(12)}</div></section>`,
  },
  {
    name: "other-grey",
    css: ".share { display: flex; height: 20px; } .share i { width: 90px; } .share i:first-child { background: #7b1f14; } .share i:last-child { background: #7cc47f; }",
    body: '<div class="share" role="img" aria-label="Nine late, nine sent"><i></i><i></i></div>',
  },
  {
    name: "row-with-a-link",
    css: "li { padding: 10px; cursor: pointer; }",
    body: `<ul><li onclick="this.querySelector('a').click()"><a href="#rope">Rope</a> <span>12 metres</span></li></ul>`,
  },
  {
    // It hangs on the bar at the foot. The focus scrolls the page, and the surface is put back at the bar after that.
    name: "focus-that-moves-its-surface",
    css: "html { scroll-padding-block-end: 220px; } body { padding-bottom: 80px; } .far { height: 1600px; } .bar { position: fixed; inset: auto 0 0; height: 56px; padding: 16px 24px; background: var(--plane); } .surface { position: absolute; left: 24px; padding: 8px; background: var(--plane); }",
    body: `<div class="far"></div><div class="surface"><button>Sign out</button></div><div class="bar">Mara Lind</div>
      <script>const it = document.querySelector(".surface"); const put = () => requestAnimationFrame(() => { it.style.top = scrollY + innerHeight - 130 + "px"; }); it.style.top = innerHeight - 130 + "px"; addEventListener("scroll", put); addEventListener("resize", put);</script>`,
  },
  {
    name: "fills-the-screen",
    body: fillsTheScreen,
  },
  {
    name: "ground-as-focus",
    css: ".item { background: var(--plane); border: 0; } .item:focus-visible { outline: none; background: var(--ink); color: var(--plane); }",
    body: '<button class="item">Rope</button>',
  },
  {
    name: "keeps-its-place",
    css: "#later { height: 180px; }",
    body: `<div id="later"></div><p>Everything else</p><script>setTimeout(() => document.getElementById("later").textContent = "Twelve orders", 300)</script>`,
  },
  {
    // A slow machine needs longer than half a second until it draws the answer to a press.
    name: "slow-answer",
    css: "#answer { height: 180px; }",
    body: `<button onclick="const end = performance.now() + 700; while (performance.now() < end); document.getElementById('answer').hidden = false">Call</button><div id="answer" hidden>Answered on channel 5</div><p>Everything else</p>`,
  },
  {
    name: "font-that-moves-nothing",
    css: `${late} .long { width: 600px; max-width: 100%; height: 420px; overflow: auto; font: 20px/1.6 Late, monospace; }`,
    body: `<p class="long" tabindex="0">${words}</p><p>Everything else</p>`,
  },
  {
    // The styles recommend this line for the head of the document.
    name: "font-that-is-asked-for-in-advance",
    css: `${late} .long { width: 600px; max-width: 100%; font: 20px/1.6 Late, monospace; }`,
    body: `<link rel="preload" href="/late.woff2" as="font" type="font/woff2" crossorigin><p class="long">${words}</p><p>Everything else</p>`,
  },
  {
    name: "drawn-with-its-font",
    css: `${late} .long { width: 600px; max-width: 100%; font: 20px/1.6 Late, monospace; }`,
    body: `<div id="all" hidden><p class="long">${words}</p><p>Everything else</p></div><script>document.fonts.load("20px Late").then(() => { document.getElementById("all").hidden = false; })</script>`,
  },
  {
    name: "one-main",
    css: ".ledger-button { background: var(--plane); } .ledger-button[data-kind=main] { background: light-dark(#111, #eee); color: light-dark(#fff, #111); }",
    body: '<button class="ledger-button" data-kind="main">Add order</button> <button class="ledger-button">Export</button>',
  },
  {
    name: "long-names-in-a-span-end-with-a-sign",
    css: "table { width: 100%; table-layout: fixed; } td a { display: flex; } td span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }",
    body: `<table><tbody>${["Rope", "Tape", "Nails", "Paint", "Glue"].map((one) => `<tr><td><a href="#${one}"><span>${one}</span></a></td><td>12</td></tr>`).join("")}</tbody></table>`,
  },
  {
    name: "title-of-a-list",
    css: "h1 { white-space: nowrap; overflow: hidden; }",
    body: '<ul><li><a href="#rope">Rope</a></li><li><a href="#tape">Tape</a></li></ul>',
  },
  {
    name: "menu-that-scrolls-in-its-clip",
    css: ".menu { position: absolute; top: 200px; width: 200px; max-height: 130px; overflow-y: auto; clip-path: inset(0); padding: 0; background: var(--plane); } .menu button { display: block; }",
    body: `<button aria-haspopup="menu" aria-expanded="false" ${toggles("m2")}>Who</button><div class="menu" id="m2" role="menu" hidden>${["Rosa", "Hemi", "Viktor", "Chloe", "Ingrid"].map((one) => `<button role="menuitem">${one}</button>`).join("")}</div>`,
  },
  {
    // While it leaves it goes past the window. Nobody has to read it there.
    name: "message-that-leaves",
    css: ".said { position: fixed; right: 16px; bottom: 16px; margin: 0; padding: 12px; background: var(--ink); color: var(--plane); transition: transform 0.2s; } .said.gone { transform: translateX(400px); }",
    body: `<button onclick="const it = document.getElementById('said2'); it.hidden = false; setTimeout(() => { it.classList.add('gone'); setTimeout(() => { it.hidden = true; }, 5000); }, 510)">Call</button><div id="said2" class="said" hidden><p>Answered on channel 5</p></div><script>addEventListener("resize", () => { const end = performance.now() + 60; while (performance.now() < end); })</script>`,
  },
  {
    name: "steps-with-their-own-words",
    css: "ol { display: flex; flex-wrap: wrap; padding: 0; list-style: none; } li { width: 120px; height: 40px; overflow: hidden; }",
    body: "<ol><li><b>Asked for</b></li><li><b>Bought</b></li><li><b>Packed</b></li><li><b>Received</b></li></ol>",
  },
  {
    name: "long-names-break",
    css: "table { width: 100%; table-layout: fixed; } td { overflow-wrap: anywhere; }",
    body: `<table><tbody>${["Rope", "Tape", "Nails", "Paint", "Glue"].map((one) => `<tr><td><a href="#${one}">${one}</a></td><td>12</td></tr>`).join("")}</tbody></table>`,
  },
];
