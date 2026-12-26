// Takes pictures of any screens in any look, for whoever works on the style.
//
//   node scripts/look.ts --out <folder> --screens machines,alert --mode dark --width 390
//     --locale zh-CN --direction rtl --density compact --full --forced --scale 2
//
// Without `--screens` it takes all of them. Without `--mode` it takes both modes.
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { type Look, show, studio, usual } from "./pictures.ts";

const { values } = parseArgs({
  options: {
    out: { type: "string" },
    screens: { type: "string" },
    mode: { type: "string" },
    width: { type: "string", default: "1440" },
    height: { type: "string" },
    scale: { type: "string", default: "1" },
    locale: { type: "string", default: usual.locale },
    direction: { type: "string", default: usual.direction },
    density: { type: "string", default: usual.density },
    full: { type: "boolean", default: false },
    forced: { type: "boolean", default: false },
  },
});
const out = resolve(values.out ?? join(tmpdir(), "folio-pictures"));
const width = Number(values.width);
const height = Number(values.height ?? (width < 500 ? 844 : 900));
const modes = (values.mode ? [values.mode] : ["light", "dark"]) as Look["mode"][];

const { open, close, screens } = await studio();
mkdirSync(out, { recursive: true });
try {
  const wanted = values.screens?.split(",") ?? screens;
  const waiting = modes.flatMap((mode) => wanted.map((screen) => ({ mode, screen })));
  const worker = async () => {
    const { page } = await open({ width, height, scale: Number(values.scale) }, values.forced);
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const { mode, screen } = next;
      const { locale, direction, density } = values as unknown as Look;
      await show(page, { ...usual, mode, screen, locale, direction, density });
      const path = join(out, `${screen}-${mode}.png`);
      await page.screenshot({ path, fullPage: values.full, animations: "disabled" });
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, waiting.length) }, worker));
  console.log(out);
} finally {
  await close();
}
