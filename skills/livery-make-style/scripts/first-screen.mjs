// Takes the pictures of a first screen and measures what a script can measure on it.
//
//   node skills/livery-make-style/scripts/first-screen.mjs <address> --name <name> --out <folder>
//
// The page has to follow the light and dark of the system. Written are `<name>-light.png` and `<name>-dark.png` at
// 1440 by 900, which distance.mjs reads, and `<name>-390-light.png` and `<name>-390-dark.png` at 390 by 844.

import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    name: { type: "string", default: "first" },
    out: { type: "string", default: "." },
    wait: { type: "string", default: "3500" },
  },
});
const [address] = positionals;
if (!address) throw new Error("Name the address of the page.");
mkdirSync(values.out, { recursive: true });

/** Runs in the page: every text that is in sight, with its place and its colour. */
function textsInSight() {
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (color) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data];
  };
  const found = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.data.trim();
    const element = node.parentElement;
    if (text.length < 2 || element.closest(":disabled, [aria-hidden='true']")) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const box = range.getClientRects()[0];
    if (!box || box.width < 4) continue;
    if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) continue;
    // A text that lies behind something, or half behind it, is not read.
    const covered = [0.2, 0.5, 0.8].some((part) => {
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height * part);
      return top && !element.contains(top) && !top.contains(element);
    });
    let opacity = 1;
    for (let it = element; it; it = it.parentElement) opacity *= getComputedStyle(it).opacity;
    if (covered || opacity < 0.05) continue;
    const style = getComputedStyle(element);
    found.push({
      text: text.slice(0, 40),
      x: box.left,
      y: box.top + box.height * 0.3,
      width: Math.max(1, box.width),
      height: Math.max(1, box.height * 0.42),
      color: rgba(element instanceof SVGElement ? style.fill : style.color),
      opacity,
      large:
        Number.parseFloat(style.fontSize) >= 24 ||
        (Number.parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700),
    });
  }
  return found;
}

/** Runs in the page: the contrast of each text with the pixels behind it, read from a picture without text. */
async function contrasts({ picture, texts }) {
  const image = new Image();
  image.src = `data:image/png;base64,${picture}`;
  await image.decode();
  const canvas = new OffscreenCanvas(image.width, image.height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const light = ([r, g, b]) =>
    0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255);
  return texts.map((one) => {
    const { data } = context.getImageData(one.x, one.y, one.width, one.height);
    const alpha = (one.color[3] / 255) * one.opacity;
    const ratios = [];
    for (let i = 0; i < data.length; i += 28) {
      const ground = [data[i], data[i + 1], data[i + 2]];
      const ink = ground.map((v, n) => one.color[n] * alpha + v * (1 - alpha));
      const [more, less] = [light(ink), light(ground)].sort((a, b) => b - a);
      ratios.push((more + 0.05) / (less + 0.05));
    }
    // Some pixels may belong to a neighbour, so the worst seventh is left out.
    ratios.sort((a, b) => a - b);
    return { text: one.text, large: one.large, ratio: ratios[Math.floor(ratios.length * 0.15)] };
  });
}

const browser = await chromium.launch();
let wrong = 0;
for (const [width, height] of [
  [1440, 900],
  [390, 844],
])
  for (const mode of ["light", "dark"]) {
    // The example of a style allows no styles but those in its files, and this script adds one below.
    const page = await browser.newPage({
      viewport: { width, height },
      colorScheme: mode,
      bypassCSP: true,
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.goto(address);
    await page.waitForTimeout(Number(values.wait));
    const name = `${values.name}${width === 1440 ? "" : `-${width}`}-${mode}.png`;
    await page.screenshot({ path: join(values.out, name) });

    const beyond = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const unloaded = await page.evaluate(
      () => document.fonts.size > 0 && ![...document.fonts].some((it) => it.status === "loaded"),
    );
    // Everything stands still from here, so that the texts and the picture without them belong together.
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: mode });
    await page.waitForTimeout(400);
    const texts = await page.evaluate(textsInSight);
    await page.addStyleTag({
      content:
        "*, ::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important; transition: none !important } svg text { fill: transparent !important }",
    });
    const picture = (await page.screenshot()).toString("base64");
    const low = (await page.evaluate(contrasts, { picture, texts })).filter(
      ({ ratio, large }) => ratio < (large ? 3 : 4.5),
    );
    const said = [
      ...errors.map((error) => `error: ${error.slice(0, 160)}`),
      ...(beyond > 0 ? [`${beyond} pixels past the edge`] : []),
      ...(unloaded ? ["no font of the page was loaded"] : []),
      ...low.map(({ text, ratio }) => `contrast ${ratio.toFixed(2)}: ${text}`),
    ];
    wrong += said.length;
    console.log(`${name}: ${texts.length} texts, ${said.length ? "" : "nothing wrong"}`);
    for (const line of said) console.log(`  ${line}`);
    await page.close();
  }
await browser.close();
if (wrong) process.exitCode = 1;
