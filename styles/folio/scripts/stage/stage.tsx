// Where the pictures are taken: one screen of the console in this style, changed from outside
// without loading the page again. It is never published.
import { LiveryProvider } from "@openlinkos/livery";
import "@openlinkos/livery/base.css";
import { pageSets } from "@openlinkos/livery-pages";
import { style } from "@openlinkos/livery-style-folio";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import "@openlinkos/livery-style-folio/style.css";
import type { Look } from "../pictures.ts";

const [set] = pageSets;
if (!set) throw new Error("There is no page set to take pictures of.");
const { manifest, Show } = set;
const root = createRoot(document.getElementById("root") as HTMLElement);
const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

/** The engine of a terminal is a file of its own, and draws when it likes. */
async function terminals(): Promise<void> {
  const all = [...document.querySelectorAll('[data-livery="terminal"]')];
  if (all.length === 0) return;
  for (let round = 0; round < 60 && !all.every((one) => one.querySelector(".xterm")); round++) {
    await wait(50);
  }
  await wait(400);
}

async function show(look: Look): Promise<void> {
  const { screen, mode, locale, direction, density, motion } = look;
  flushSync(() =>
    root.render(
      <LiveryProvider
        style={style}
        mode={mode}
        density={density}
        locale={locale}
        direction={direction}
        motion={motion}
        now={manifest.now}
        timeZone={manifest.timeZone}
        navigate={() => {}}
      >
        <Show key={JSON.stringify(look)} screen={screen} locale={locale} />
      </LiveryProvider>,
    ),
  );
  scrollTo(0, 0);
  if (motion === "full") return;
  await document.fonts.ready;
  await terminals();
  // Twice, because some parts measure themselves and are drawn once more.
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
}

Object.assign(window, { show, screens: manifest.screens.map(({ id }) => id) });
