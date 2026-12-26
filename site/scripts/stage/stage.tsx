// Where shots.ts takes its pictures: one screen of a page set in one look, changed from outside
// without loading the page again. It is never published.
import { LiveryProvider, Toasts } from "@openlinkos/livery";
import "@openlinkos/livery/base.css";
import "./sheets.ts";
import "./stage.css";
import { pageSets } from "@openlinkos/livery-pages";
import type { ComponentType } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { Example } from "../../src/example.ts";
import { neutral, programOf, ready, wear } from "../../src/styles.ts";
import type { Look } from "../shots.ts";
import { portraits } from "./portraits.tsx";

const [set] = pageSets;
if (!set) throw new Error("There is no page set to take pictures of.");
const { manifest, Show } = set;
const root = createRoot(document.getElementById("root") as HTMLElement);

const components = import.meta.glob<readonly Example[]>("../../src/components/*.tsx", {
  import: "examples",
});
/** What is seen of these only when they are open. The first one in the example is opened. */
const opened = new Set([
  "combobox",
  "command-palette",
  "confirm-dialog",
  "date-time-input",
  "dialog",
  "drawer",
  "menu",
  "object-switcher",
  "popover",
  "select",
  "time-range-input",
  "toasts",
  "tooltip",
]);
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

interface PartProps {
  readonly id: string;
  readonly Example: ComponentType;
}

/** A component at work, in the middle of a page. */
function Part({ id, Example }: PartProps) {
  return (
    <main className="part" data-part={id}>
      <Example />
      {id === "toasts" && <Toasts />}
    </main>
  );
}

/** What is seen of an overlay is what it opens. */
async function open(id: string): Promise<void> {
  if (!opened.has(id)) return;
  const trigger = document.querySelector<HTMLElement>(".part :is(button, input, [tabindex])");
  trigger?.focus();
  // The list of a combobox opens by its key.
  if (id === "combobox") {
    trigger?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  } else if (id !== "tooltip") {
    trigger?.click();
  }
  await wait(400);
}

async function show(look: Look): Promise<void> {
  await ready(look.style);
  const examples = look.isPart
    ? await components[`../../src/components/${look.screen}.tsx`]?.()
    : undefined;
  const Example = look.isPart ? (portraits[look.screen] ?? examples?.[0]?.Show) : undefined;
  if (look.isPart && !Example) throw new Error(`There is no example of ${look.screen}`);
  wear(look.style);
  // Without it every style would look like the base, in pictures that say something else.
  const worn = document.querySelector<HTMLLinkElement>(`link[data-look="${look.style}"]`);
  if (look.style !== neutral && worn?.media !== "all") {
    throw new Error(`The stage does not wear ${look.style}`);
  }
  flushSync(() =>
    root.render(
      <LiveryProvider
        style={programOf(look.style)}
        mode={look.mode}
        density={look.density ?? "comfortable"}
        locale={look.language}
        direction={look.direction ?? "ltr"}
        motion="none"
        now={manifest.now}
        timeZone={manifest.timeZone}
        navigate={() => {}}
      >
        {Example ? (
          <Part key={JSON.stringify(look)} id={look.screen} Example={Example} />
        ) : (
          <Show key={JSON.stringify(look)} screen={look.screen} locale={look.language} />
        )}
      </LiveryProvider>,
    ),
  );
  scrollTo(0, 0);
  await document.fonts.ready;
  await terminals();
  if (look.isPart) await open(look.screen);
  // Twice, because some parts measure themselves and are drawn once more.
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
}

Object.assign(window, { show });
