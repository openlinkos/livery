import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join, relative, resolve } from "node:path";
import { parseArgs, stripVTControlCharacters } from "node:util";
import { screens } from "@openlinkos/livery-example";
import {
  capabilities,
  filesOf,
  type Item,
  type Layer,
  layerOf,
  layers,
  root,
  type Style,
} from "./layers.ts";
import type { StyleToMeasure } from "./measure.ts";

/**
 * Says how far a style is: which layers of spec/layers.md are there, what people can do in it, which tests fail
 * and what comes next. Pages that are not drawn yet are named and not tested.
 *
 *   pnpm progress <name of a style, or a folder> [--files] [--all] [--json]
 *
 * --files  reads the files and opens no page, which takes a second
 * --all    names everything that is done as well
 */
const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    files: { type: "boolean" },
    all: { type: "boolean" },
    json: { type: "boolean" },
  },
  args: process.argv.slice(2).filter((one) => one !== "--"),
});
const [named = ""] = positionals;
const folder = [join(root, "styles", named), resolve(process.env.INIT_CWD ?? ".", named)].find(
  (one) => named && existsSync(join(one, "style.json")),
);
if (!folder) {
  console.error(
    named
      ? `There is no style.json in styles/${named} or in ${named}. pnpm new-style <name> begins a style.`
      : "Say which style: pnpm progress <name>",
  );
  process.exit(1);
}
const style = JSON.parse(readFileSync(join(folder, "style.json"), "utf8")) as Style;
/** What the pages of a style say. */
async function seenOf(folder: string, style: Style): Promise<Item[]> {
  const found: Item[] = [];
  const say = (
    layer: Layer,
    step: number,
    what: string,
    wrong: string[],
    rest: Pick<Item, "read"> & { state?: Item["state"] } = {},
  ) => {
    const { state = "open", ...more } = rest;
    found.push({
      layer,
      step,
      what,
      state: wrong.length === 0 ? "done" : state,
      ...(wrong.length > 0 && { more: wrong }),
      ...more,
    });
  };

  // Every tool below reads these two: vite.config.ts builds this style alone, and the tests go through it alone.
  const out = join(root, ".livery/progress", style.id);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  process.env.LIVERY_STYLE = folder;
  process.env.LIVERY_STYLE_OUT = join(out, "preview");
  const built = spawnSync("pnpm", ["--filter", "./preview", "run", "build"], {
    cwd: root,
    encoding: "utf8",
  });
  if (built.status !== 0) {
    const said = stripVTControlCharacters(built.stderr + built.stdout)
      .split("\n")
      .filter((line) => line.trim() && !/ELIFECYCLE|^> |^\$ |transforming|vite v/.test(line));
    say("Pages", 4, "The example application can be built", said.slice(0, 12));
    return found;
  }

  const { withPreview } = await import("./serve.ts");
  const { wrongParts } = await import("./parts.ts");
  /** The addresses at which a page of the style stands. */
  const drawn = new Set<string>();
  let hasFrame = false;
  let hasParts = false;
  const all = [
    ...new Set([...screens.map((one) => one.address), ...capabilities.flatMap((one) => one.at)]),
  ].filter((address) => !address.startsWith("/parts/"));
  for (const name of Object.keys(style.components)) drawn.add(`/parts/${name}`);
  await withPreview(async (served) => {
    const at = (address: string) => `${served.origin}/view/${style.id}${address}`;
    const context = await served.open(1440, "light");
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message.split("\n")[0] ?? ""));
    const broken: string[] = [];
    for (const address of [...all, "/parts"]) {
      errors.length = 0;
      await page.goto(at(address));
      const there = await page
        .waitForFunction(
          () =>
            document.querySelector("[data-not-drawn]")
              ? "not"
              : [...document.querySelectorAll("h1, [role=dialog], [data-part]")].some((one) =>
                    one.checkVisibility(),
                  )
                ? "drawn"
                : false,
          undefined,
          { timeout: 3000 },
        )
        .then((one) => one.jsonValue())
        .catch(() => "nothing");
      if (errors.length > 0) broken.push(`${address}: ${errors[0]}`);
      else if (there === "nothing") broken.push(`${address}: no \`h1\` is seen there`);
      else if (there === "drawn" && address === "/parts")
        hasParts = (await page.locator("[data-part]").count()) > 0;
      else if (there === "drawn") drawn.add(address);
      if (address === "/experiments") hasFrame = (await page.getByRole("navigation").count()) > 0;
    }
    await context.close();

    say(
      "Pages",
      4,
      "The frame is around the pages",
      hasFrame ? [] : ["There is no `navigation` at /experiments yet"],
      { read: "spec/recipes.md#frame" },
    );
    say(
      "Pages",
      4,
      "The first list is drawn",
      drawn.has("/experiments")
        ? []
        : ["/experiments shows its questions, its data and its words, and no page yet"],
      { read: "spec/recipes.md#list" },
    );
    const missing = all.filter(
      (address) =>
        address !== "/experiments" &&
        !drawn.has(address) &&
        !broken.some((one) => one.startsWith(`${address}:`)),
    );
    say(
      "Pages",
      5,
      `Every address of the example is drawn (${all.filter((one) => drawn.has(one)).length} of ${all.length})`,
      missing.length > 0 ? [`Not drawn yet: ${missing.join(", ")}`] : [],
      { read: "example/README.md#pages" },
    );
    say("Pages", 4, "No page breaks", broken);

    const names = Object.keys({ ...style.components, ...style.own });
    const wrong = hasParts ? await wrongParts(served, style.id, names) : [];
    say(
      "Components",
      6,
      "Every component is shown at /parts, and alone at /parts/<name>",
      hasParts
        ? [
            ...wrong.map((one) => `/parts/${one.name}: ${one.what}`),
            ...(names.length === 0 ? ["style.json names no component"] : []),
          ]
        : ["No element with `data-part` is at /parts yet"],
      { read: "spec/style.md#the-example" },
    );
  });

  tried(style, out, drawn, hasFrame, say);
  await measured(style, drawn, say);
  return found;
}

type Say = (
  layer: Layer,
  step: number,
  what: string,
  wrong: string[],
  rest?: Pick<Item, "read"> & { state?: Item["state"] },
) => void;

/** Runs the tests of the capabilities whose pages are drawn, and puts what they say into words. */
function tried(style: Style, out: string, drawn: Set<string>, hasFrame: boolean, say: Say) {
  const has = (id: string) => {
    const entry = style.capabilities?.[id];
    return !(typeof entry === "object" && "has-not" in entry);
  };
  const wanted = capabilities.filter((one) => has(one.id));
  const isFrame = (id: string) => id.startsWith("frame.");
  /** A frame can be tried around pages that are not drawn, apart from two lines that need what is on a page. */
  const missingAt = (one: { id: string; at: string[] }) =>
    (isFrame(one.id) ? one.at.slice(0, /waiting|lost/.test(one.id) ? 1 : 0) : one.at).filter(
      (address) => !drawn.has(address),
    );
  const canBeTried = (one: { id: string; at: string[] }) =>
    isFrame(one.id) ? hasFrame : drawn.has(one.at[0] ?? "");
  const ready = wanted.filter(canBeTried);
  const others = ["/settings", "/experiments", "/experiments/new"].filter((one) => drawn.has(one));
  const waiting = new Map<string, string[]>();
  const wait = (id: string, address: string) =>
    waiting.set(address, [...(waiting.get(address) ?? []), id]);
  for (const one of wanted.filter((one) => !canBeTried(one)))
    wait(one.id, isFrame(one.id) ? "the frame" : (missingAt(one)[0] ?? ""));

  /** What was in the way, and at which widths. */
  const failed = new Map<string, Map<string, string[]>>();
  /** At how many widths each was done. Only a test that ran and passed counts. */
  const passed = new Map<string, number>();
  const more: string[] = [];
  if (ready.length > 0 || others.length > 0) {
    const file = join(out, "tests.json");
    const escaped = (words: string[]) =>
      words.map((one) => one.replace(/[.\\/]/g, "\\$&")).join("|");
    const pattern = [
      ...(ready.length > 0 ? [`(^| )(${escaped(ready.map((one) => one.id))}) at \\d+: `] : []),
      ...(others.length > 0 ? [` at (${escaped(others)}): `] : []),
    ].join("|");
    const run = spawnSync(
      "pnpm",
      [
        "exec",
        "vitest",
        "run",
        "--project",
        "repository",
        "test/capabilities.test.ts",
        "test/access.test.ts",
        "-t",
        pattern,
        `--maxConcurrency=${Math.max(5, availableParallelism())}`,
        "--reporter=json",
        `--outputFile=${file}`,
      ],
      { cwd: root, encoding: "utf8" },
    );
    const results = existsSync(file)
      ? (JSON.parse(readFileSync(file, "utf8")) as {
          testResults: {
            name: string;
            message: string;
            assertionResults: { title: string; status: string; failureMessages: string[] }[];
          }[];
        })
      : undefined;
    const stopped = results?.testResults.find(
      (one) => one.message && one.assertionResults.length === 0,
    );
    if (!results || stopped) {
      const said = stripVTControlCharacters(stopped?.message ?? run.stderr).split("\n")[0] ?? "";
      say("Flows", 5, "The tests can use the style", [`example/driver.ts: ${said}`], {
        read: "test/driver.ts",
      });
      return;
    }
    for (const { title, status, failureMessages } of results.testResults.flatMap(
      (one) => one.assertionResults,
    )) {
      const [, id = "", width = ""] = /^([a-z-]+\.[a-z-]+) at (\d+)/.exec(title) ?? [];
      if (status === "passed" && id) passed.set(id, (passed.get(id) ?? 0) + 1);
      if (status !== "failed") continue;
      const why = reasonOf(failureMessages[0] ?? "");
      if (id) {
        const reasons = failed.get(id) ?? new Map<string, string[]>();
        failed.set(id, reasons.set(why, [...(reasons.get(why) ?? []), width]));
      } else
        more.push(`${title.charAt(0).toUpperCase()}${title.slice(1)}. It stopped there: ${why}`);
    }
  }

  for (const layer of layers) {
    const mine = ready.filter((one) => layerOf(one.id) === layer);
    const good = mine.filter((one) => passed.get(one.id) === one.widths.length);
    const silent = mine.filter((one) => !good.includes(one) && !failed.has(one.id));
    if (silent.length > 0)
      say(layer, 5, "Every test that can be run gives an answer", [
        `No answer came from the test of ${silent.map((one) => one.id).join(", ")}`,
      ]);
    if (good.length > 0)
      say(layer, 5, `People can do it: ${good.map((one) => one.id).join(", ")}`, []);
    for (const one of mine.filter(({ id }) => failed.has(id))) {
      const [missing] = missingAt(one);
      const reasons = failed.get(one.id) ?? new Map<string, string[]>();
      if (missing) wait(one.id, missing);
      else
        say(
          layer,
          5,
          `${one.id}: ${one.what}`,
          [
            ...[...reasons].map(([why, widths]) => `at ${widths.join(" and ")} pixels: ${why}`),
            `How it is tried: ${one.tested}`,
            ...(one.required
              ? []
              : ["It is optional. A style without it gives the reason under `has-not`"]),
          ],
          { read: "spec/capabilities.md" },
        );
    }
  }
  if (others.length > 0)
    say("Accessibility", 5, "The focus and the names of choices", more, {
      read: "test/access.test.ts",
    });
  if (waiting.size > 0)
    say(
      "Flows",
      5,
      `${[...waiting.values()].flat().length} capabilities can be tried when their page is drawn`,
      [...waiting].map(([address, ids]) => `${address}: ${ids.join(", ")}`),
      { state: "waits", read: "spec/capabilities.md" },
    );
  const without = capabilities.filter((one) => !has(one.id)).map((one) => one.id);
  if (without.length > 0)
    say("Flows", 5, `Not tried, because style.json gives a reason: ${without.join(", ")}`, []);
}

/** The first line of a failed test, or what it was waiting for. */
function reasonOf(message: string): string {
  const lines = stripVTControlCharacters(message)
    .split("\n")
    .map((line) => line.trim());
  const waits = lines.find((line) => /waiting for /.test(line))?.replace(/^-\s*/, "");
  const first = (lines[0] ?? "").replace(/^(\w*Error): /, "");
  return waits && /Timeout/.test(first)
    ? `${waits}, which did not come`
    : first.replace(/ \/\/ Object\.is equality$/, "");
}

const measuredIn: Record<string, Layer> = {
  values: "Foundations",
  rows: "Foundations",
  durations: "Foundations",
  "reduced-motion": "Accessibility",
  accessibility: "Accessibility",
  targets: "Accessibility",
  zoom: "Accessibility",
  "contrast-light": "Accessibility",
  "contrast-dark": "Accessibility",
  "marks-light": "Accessibility",
  "marks-dark": "Accessibility",
};
/** Holds the screens that are drawn to the promises of the style and to the specification. */
async function measured(style: Style, drawn: Set<string>, say: Say) {
  const { promises, values } = style;
  const shown = screens.filter((one) => drawn.has(one.address));
  const needs = [
    ...["text", "page", "ground"].filter((name) => !values[name]).map((name) => `values.${name}`),
    ...(promises.mainAction ? [] : ["promises.mainAction"]),
  ];
  if (shown.length === 0 || needs.length > 0) {
    say(
      "Foundations",
      5,
      "The pages are measured: contrast, sizes, width, what is pressed, movement",
      [
        shown.length === 0
          ? "It begins with the first page that is drawn"
          : `It begins when style.json has ${needs.map((one) => `\`${one}\``).join(", ")}${promises.mainAction ? "" : ". `mainAction` is a selector that finds every main action"}`,
      ],
      { state: "waits", read: "spec/checks.md" },
    );
    return;
  }
  const { measure } = await import("./measure.ts");
  for (const { check, what, measured, wrong } of await measure(style as StyleToMeasure, shown)) {
    const each = [...new Set(wrong)];
    say(
      measuredIn[check] ?? "Pages",
      9,
      `${what} (${measured})`,
      [...each.slice(0, 6), ...(each.length > 6 ? [`and ${each.length - 6} more`] : [])],
      { read: "spec/checks.md" },
    );
  }
}

const steps = "skills/livery-make-style/SKILL.md";
/** What the skill calls a step. */
function titleOf(step = 0) {
  const title = new RegExp(`^## ${step}\\. (.+)$`, "m").exec(
    readFileSync(join(root, steps), "utf8"),
  )?.[1];
  if (!title) throw new Error(`${steps} has no step ${step}.`);
  return title;
}

function print(items: Item[]) {
  const lines: string[] = [
    `${style.name} ${style.version}, ${relative(root, folder as string)}`,
    "",
  ];
  const signs = { done: "done  ", open: "open  ", waits: "waits ", thin: "could " };
  for (const layer of layers) {
    const mine = items.filter((one) => one.layer === layer);
    const asked = mine.filter((one) => one.state === "done" || one.state === "open");
    const open = asked.filter((one) => one.state === "open").length;
    lines.push(
      open === 0
        ? `${layer}: ${mine.some((one) => one.state === "waits") ? "nothing is wrong, and something was not tried" : "complete"}`
        : `${layer}: ${asked.length - open} of ${asked.length} done`,
    );
    for (const one of mine.sort((a, b) => a.step - b.step)) {
      if (one.state === "done" && !options.all) continue;
      lines.push(`  ${signs[one.state]}${one.what}`);
      for (const more of one.more ?? []) lines.push(`          ${more}`);
    }
    lines.push("");
  }
  const open = items.filter((one) => one.state === "open").sort((a, b) => a.step - b.step);
  if (open.length === 0) {
    lines.push(
      options.files
        ? "Nothing is missing in the files. Without --files the pages are opened and tried as well."
        : "Nothing is open. This command sees that a text is there, and not whether it answers its question: hold each against spec/layers.md. Left are pnpm test, pnpm press, pnpm check-styles, and other eyes than yours. spec/contribute.md says how to hand the style in.",
    );
  } else {
    const step = open[0]?.step;
    const now = open.filter((one) => one.step === step);
    lines.push(`Next: step ${step} of ${steps}, "${titleOf(step)}"`);
    for (const one of now.slice(0, 4))
      lines.push(`  ${one.what}${one.read ? ` -> ${one.read}` : ""}`);
    if (now.length > 4) lines.push(`  and ${now.length - 4} more of this step, listed above`);
  }
  console.log(lines.join("\n"));
}

const items = filesOf(folder);
if (!options.files) items.push(...(await seenOf(folder, style)));

if (options.json)
  console.log(JSON.stringify({ style: style.id, version: style.version, items }, null, 2));
else print(items);
