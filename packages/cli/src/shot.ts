import { mkdirSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import type { Given, Run } from "./commands.ts";
import {
  comparePictures,
  modes,
  ownFolder,
  pagesFor,
  shotsIn,
  takePictures,
  troubleIn,
  writeTrouble,
} from "./pictures.ts";
import { openProject } from "./project.ts";
import { percent, writeReport } from "./report.ts";
import { columns, count, exitCode, Stop } from "./result.ts";
import type { Mode } from "./style-manifest.ts";

const listed = (text: unknown) =>
  String(text)
    .split(",")
    .map((one) => one.trim())
    .filter(Boolean);

export const run: Run = async ({ words, options, folder, tell }: Given) => {
  const project = openProject(folder);
  const { root, settings } = project;
  const widths = options.widths ? listed(options.widths).map(Number) : settings.widths;
  if (widths.some((width) => !Number.isInteger(width) || width < 200 || width > 4000))
    throw new Stop("a width is a number of pixels, from 200 to 4000", exitCode.usage);
  const wantedModes = options.modes ? listed(options.modes) : modes;
  if (wantedModes.some((mode) => !(modes as readonly string[]).includes(mode)))
    throw new Stop("a mode is light or dark", exitCode.usage);
  const pages = pagesFor(project, words);
  const out = options.out ? resolve(folder, String(options.out)) : ownFolder(root, "shots");
  const against = options.against ? resolve(folder, String(options.against)) : undefined;
  if (against === out)
    throw new Stop("--against is the folder that the new pictures go to", exitCode.usage);
  const old = against && shotsIn(against);
  if (against && !old)
    throw new Stop(`there are no pictures in ${options.against}`, exitCode.usage);
  mkdirSync(out, { recursive: true });

  const { shots, now, browser } = await takePictures(project, {
    pages,
    widths,
    modes: wantedModes as readonly Mode[],
    url: options.url as string | undefined,
    out,
    ...(old && { now: old.now }),
    tell,
  });
  const here = (path: string) => relative(folder, path) || ".";
  const problems = troubleIn(shots);
  let compared = "";
  let pictures: Awaited<ReturnType<typeof comparePictures>> = [];
  if (against) {
    pictures = await comparePictures(root, { before: against, after: out });
    const report = join(out, "report.html");
    const text = writeReport(out, {
      title: "Before and after",
      names: ["Before", "After"],
      facts: [["Pictures", `${pictures.length}`]],
      sections: [],
      pictures,
    });
    writeFileSync(report, text);
    const changed = pictures.filter(({ differs }) => differs > 0);
    compared = `Different: ${changed.length} of ${count(pictures.length, "picture")}\n${columns(
      changed.map(({ shot, differs }) => [shot.file, percent(differs)]),
    )}Side by side: ${here(report)}\n`;
  }
  const output = `${problems.length > 0 ? `${writeTrouble(shots)}\n` : ""}${compared}${count(shots.length, "picture")} of ${count(pages.length, "page")} in ${here(out)}, ${
    problems.length === 0 ? "nothing wrong found" : count(problems.length, "problem")
  }\n`;
  return {
    code: problems.length > 0 ? exitCode.found : exitCode.ok,
    output,
    data: {
      folder: out,
      now,
      browser,
      shots,
      ...(against && {
        compared: pictures.map(({ shot, before, after, differs }) => ({
          file: shot.file,
          before,
          after,
          differs,
        })),
        report: join(out, "report.html"),
      }),
    },
  };
};
