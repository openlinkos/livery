// How far styles or directions stand from each other by their decisions, and what their pictures are like.
//
//   node skills/livery-make-style/scripts/distance.mjs <folder> [--out <folder>]
//
// The folder holds `<name>.json` for each direction, as decision-record.md describes it, and the pictures
// `<name>-light.png` and `<name>-dark.png` of its first screen at 1440 by 900. Official styles need only the
// pictures: where they stand is written in spec/difference.json.
//
// The numbers of a picture describe it and prove nothing. Whether two styles can be told apart is seen in
// thumbnails.png.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { chromium } from "playwright";

const [folder, , out = folder] = process.argv.slice(2);
if (!folder) throw new Error("Name the folder with the records and the pictures.");
mkdirSync(out, { recursive: true });

const { decisions } = JSON.parse(
  readFileSync(new URL("../../../spec/difference.json", import.meta.url), "utf8"),
);
const all = Object.keys(decisions);
/** The first eight decide what an application is like. */
const composition = all.slice(0, 8);

const files = readdirSync(folder);
const names = files
  .filter((file) => file.endsWith("-light.png") && !file.endsWith("-390-light.png"))
  .map((file) => basename(file, "-light.png"));
const positions = Object.fromEntries(
  names.map((name) => {
    if (!files.includes(`${name}.json`))
      return [name, Object.fromEntries(all.map((id) => [id, decisions[id].taken[name]]))];
    const record = JSON.parse(readFileSync(join(folder, `${name}.json`), "utf8"));
    return [name, Object.fromEntries(all.map((id) => [id, record.decisions[id]?.position]))];
  }),
);
for (const name of names)
  for (const id of all)
    if (!decisions[id].positions[positions[name][id]])
      console.log(
        `${name}: "${positions[name][id]}" is no position of ${id} in spec/difference.json`,
      );

const picture = (name, mode) =>
  `data:image/png;base64,${readFileSync(join(folder, `${name}-${mode}.png`)).toString("base64")}`;
const pictures = names.map((name) => ({
  name,
  light: picture(name, "light"),
  dark: picture(name, "dark"),
}));

/** Runs in the page: what a picture is like without knowing what is on it. */
async function measure(pictures) {
  const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lab = (r, g, b) => {
    const [x, y, z] = [r, g, b].map((v) => linear(v / 255));
    const l = Math.cbrt(0.4122214708 * x + 0.5363325363 * y + 0.0514459929 * z);
    const m = Math.cbrt(0.2119034982 * x + 0.6806995451 * y + 0.1073969566 * z);
    const s = Math.cbrt(0.0883024619 * x + 0.2817188376 * y + 0.6299787005 * z);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  };
  const one = async (source) => {
    const image = new Image();
    image.src = source;
    await image.decode();
    const canvas = new OffscreenCanvas(720, 450);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0, 720, 450);
    const { data } = context.getImageData(0, 0, 720, 450);
    const lightness = new Float32Array(720 * 450);
    const hues = new Array(12).fill(0);
    let coloured = 0;
    for (let i = 0; i < lightness.length; i++) {
      const [l, a, b] = lab(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
      lightness[i] = l;
      if (Math.hypot(a, b) < 0.06) continue;
      coloured++;
      hues[Math.floor(((Math.atan2(b, a) / Math.PI + 2) % 2) * 6)]++;
    }
    // Where something is drawn, whatever its colour: the differences between neighbours.
    let edges = 0;
    for (let y = 1; y < 450; y++)
      for (let x = 1; x < 720; x++) {
        const at = y * 720 + x;
        const step =
          Math.abs(lightness[at] - lightness[at - 1]) +
          Math.abs(lightness[at] - lightness[at - 720]);
        if (step > 0.06) edges++;
      }
    const sorted = [...lightness].sort((a, b) => a - b);
    return {
      ground: sorted[Math.floor(sorted.length / 2)],
      coloured: coloured / lightness.length,
      hue: coloured / lightness.length < 0.01 ? null : hues.indexOf(Math.max(...hues)) * 30 + 15,
      detail: edges / lightness.length,
    };
  };
  return Promise.all(
    pictures.map(async ({ name, light, dark }) => ({
      name,
      light: await one(light),
      dark: await one(dark),
    })),
  );
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: names.length * 382 + 12, height: 1000 } });
const measured = await page.evaluate(measure, pictures);

const percent = (v) => `${(v * 100).toFixed(1)} %`;
console.log("\nEach alone (light / dark)");
console.table(
  Object.fromEntries(
    measured.map(({ name, light, dark }) => [
      name,
      {
        "lightness of the ground": `${light.ground.toFixed(2)} / ${dark.ground.toFixed(2)}`,
        "share with a hue": `${percent(light.coloured)} / ${percent(dark.coloured)}`,
        "most frequent hue": `${light.hue ?? "none"} / ${dark.hue ?? "none"}`,
        "share of edges": `${percent(light.detail)} / ${percent(dark.detail)}`,
      },
    ]),
  ),
);

const pairs = names.flatMap((a, i) => names.slice(i + 1).map((b) => [a, b]));
const results = pairs.map(([a, b]) => {
  const differ = all.filter((id) => positions[a][id] !== positions[b][id]);
  const first = differ.filter((id) => composition.includes(id)).length;
  const enough =
    differ.length >= 9 &&
    first >= 4 &&
    differ.includes("hierarchy") &&
    differ.includes("separation");
  return {
    pair: `${a}, ${b}`,
    "decisions of 18": differ.length,
    "of the first 8": first,
    same: all.filter((id) => !differ.includes(id)).join(", "),
    enough,
  };
});
console.log("Each pair");
console.table(results);

// The glance: 370 pixels wide, side by side, in light and dark, then without colour.
const row = (mode, grey) =>
  `<div class="${grey ? "grey" : ""}">${pictures.map((one) => `<img src="${one[mode]}">`).join("")}</div>`;
await page.setContent(
  `<style>body{margin:12px;background:#777}div{display:flex;gap:12px;margin-bottom:12px}img{width:370px;display:block}.grey{filter:grayscale(1)}</style>${row("light")}${row("dark")}${row("light", true)}${row("dark", true)}`,
);
await page.waitForFunction(() => [...document.images].every((image) => image.complete));
await page.screenshot({ path: join(out, "thumbnails.png"), fullPage: true });
await browser.close();
writeFileSync(
  join(out, "distance.json"),
  JSON.stringify({ positions, measured, pairs: results }, null, 2),
);
console.log(
  `Look at ${join(out, "thumbnails.png")}: each has to be known at a glance, also in grey.`,
);
if (results.some((it) => !it.enough)) process.exitCode = 1;
