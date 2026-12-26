import { readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { screens } from "@openlinkos/livery-example";
import type { Page } from "playwright";
import { type Mode, settled, withPreview } from "./serve.ts";

/**
 * Takes the pictures for two of the tests in spec/difference.md.
 *
 *   pnpm pair <new style> <other style> --out <folder> [--mode dark] [--screen flights]
 *
 * <screen>-values.png  the other style with the colours, fonts, corners and shadows of the new one
 * <screen>-real.png    the new style
 * <screen>-<style>-blocks.png  each style in grey, with a bar in place of each line of text
 */
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string", default: "pair" },
    mode: { type: "string", default: "light" },
    screen: { type: "string" },
  },
  args: process.argv.slice(2).filter((one) => one !== "--"),
});
const [made, other] = positionals;
if (!made || !other) throw new Error("Name two styles: the new one and the other.");
const out = resolve(process.env.INIT_CWD ?? ".", values.out);
await mkdir(out, { recursive: true });

const file = (path: string) => new URL(`../../styles/${path}`, import.meta.url);
const read = (style: string) =>
  JSON.parse(readFileSync(file(`${style}/style.json`), "utf8")).values as Record<string, string>;
const [ours, theirs] = [read(made), read(other)];

/** The rules of the fonts, with the files in them, because the other style does not serve them. */
const fonts = readFileSync(file(`${made}/values/fonts.css`), "utf8").replace(
  /url\("\.\.\/(fonts\/[^"]+)"\)/g,
  (_, path: string) =>
    `url("data:font/woff2;base64,${readFileSync(file(`${made}/${path}`)).toString("base64")}")`,
);

/** The declarations that give the names of the other style what the same jobs have in the new one. */
async function exchanged(page: Page): Promise<string> {
  const found = await page.evaluate((names) => {
    const style = getComputedStyle(document.documentElement);
    return Object.fromEntries(
      Object.entries(names).map(([job, name]) => [job, style.getPropertyValue(name).trim()]),
    );
  }, ours);
  return Object.entries(theirs)
    .filter(([job]) => !/^(size|height|time|ease)/.test(job))
    .flatMap(([job, name]) => {
      // What the new style does without has no line, no corner and no shadow in the other one either.
      const none = /^(line|field-edge)/.test(job)
        ? "transparent"
        : job.startsWith("radius")
          ? "0px"
          : job.startsWith("shadow")
            ? "none"
            : undefined;
      const value = found[job] ?? none;
      return value ? [`${name}: ${value} !important;`] : [];
    })
    .join("\n");
}

/** Runs in the page: grey, and a bar as wide as each line of text in its place. */
function blocks() {
  const bars: { x: number; y: number; width: number; height: number; colour: string }[] = [];
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const text = texts.currentNode;
    const holder = text.parentElement;
    if (!text.textContent?.trim() || !holder?.checkVisibility({ opacityProperty: true })) continue;
    const { color, fill, fontSize } = getComputedStyle(holder);
    // What is only read aloud has a box of one pixel.
    if (holder.getBoundingClientRect().width < 3) continue;
    const range = document.createRange();
    range.selectNodeContents(text);
    for (const line of range.getClientRects()) {
      const [x, y] = [line.x + line.width / 2, line.y + line.height / 2];
      const there = document.elementFromPoint(x, y);
      if (!there || !(holder.contains(there) || there.contains(holder))) continue;
      const height = Number.parseFloat(fontSize) * 0.52;
      bars.push({
        x: line.x,
        y: y - height / 2,
        width: line.width,
        height,
        colour: holder.closest("svg") ? fill : color,
      });
    }
  }
  const sheet = document.createElement("style");
  sheet.textContent = `
    html { filter: grayscale(1); }
    *, *::placeholder { color: transparent !important; transition: none !important; }
    svg text { fill: transparent !important; }`;
  document.head.append(sheet);
  for (const { x, y, width, height, colour } of bars) {
    const bar = document.createElement("i");
    bar.style.cssText = `position:fixed;z-index:9999;left:${x}px;top:${y}px;width:${width}px;height:${height}px;background:${colour}`;
    document.body.append(bar);
  }
}

await withPreview(async ({ origin, open }) => {
  const context = await open(1440, values.mode as Mode, { bypassCSP: true, deviceScaleFactor: 1 });
  const page = await context.newPage();
  for (const { id, address } of screens.filter(
    (one) => !values.screen || one.id === values.screen,
  )) {
    const show = async (style: string) => {
      await page.goto(`${origin}/view/${style}${address}`);
      await settled(page);
    };
    const take = (name: string) => page.screenshot({ path: join(out, `${id}-${name}.png`) });
    await show(made);
    const declarations = await exchanged(page);
    await take("real");
    await page.evaluate(blocks);
    await take(`${made}-blocks`);
    await show(other);
    await page.addStyleTag({ content: `${fonts}\n:root { ${declarations} }` });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await take("values");
    await show(other);
    await page.evaluate(blocks);
    await take(`${other}-blocks`);
  }
});
console.log(`${screens.length} screens in ${out}`);
