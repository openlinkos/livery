// What `switch` and `upgrade` do around a change: count what `check` finds, take the pictures, and
// say afterwards what is different.
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Change, read, sizeOf } from "./changes.ts";
import { checkCode, type Finding } from "./check.ts";
import { filesIn, isOwn } from "./check-files.ts";
import {
  type Compared,
  comparePictures,
  modes,
  type Shots,
  takePictures,
  troubleIn,
} from "./pictures.ts";
import type { Project } from "./project.ts";
import { type Report, writeReport } from "./report.ts";
import { count, Stop } from "./result.ts";

/** What `livery check` finds in the folders of `livery.json`. */
export function findingsIn({ root, settings }: Project): readonly Finding[] {
  const paths = settings.check.filter((path) => existsSync(join(root, path)));
  return filesIn(root, paths).flatMap((file) =>
    checkCode(read(root, file), file, { own: isOwn(root, settings, join(root, file)) }),
  );
}

/** What is there after a change and was not there before, by file, rule and what was found. */
export function newFindings(before: readonly Finding[], after: readonly Finding[]) {
  const key = ({ file, rule, what }: Finding) => `${file}\n${rule}\n${what}`;
  const known = new Map<string, number>();
  for (const one of before) known.set(key(one), (known.get(key(one)) ?? 0) + 1);
  return after.filter((one) => {
    const left = known.get(key(one)) ?? 0;
    known.set(key(one), left - 1);
    return left <= 0;
  });
}

export interface Side {
  readonly shots?: Shots;
  /** Why there are no pictures. */
  readonly why?: string;
}

/** The pictures, or why there are none: a change is worth something without them. */
export async function picturesIn(
  project: Project,
  out: string,
  { now, tell }: { readonly now?: string | undefined; readonly tell: (what: string) => void },
): Promise<Side> {
  const { pages, widths } = project.settings;
  if (pages.length === 0) return { why: 'livery.json has no "pages"' };
  try {
    rmSync(out, { recursive: true, force: true });
    return { shots: await takePictures(project, { pages, widths, modes, out, now, tell }) };
  } catch (error) {
    if (error instanceof Stop) return { why: error.message };
    throw error;
  }
}

/** What is wrong on a page now and was not before. */
export function newTrouble(before: Shots, after: Shots) {
  const known = new Set(
    before.shots.flatMap(({ file, problems }) =>
      problems.map(({ kind, what }) => `${file} ${kind} ${what}`),
    ),
  );
  // Figures and words can differ between two looks when something was cut off in both.
  const kinds = new Set(
    before.shots.flatMap(({ file, problems }) =>
      problems.map(({ kind, what }) => `${file} ${kind} ${/“(.*?)”/.exec(what)?.[1] ?? what}`),
    ),
  );
  return after.shots.map((shot) => ({
    ...shot,
    problems: shot.problems.filter(
      ({ kind, what }) =>
        !known.has(`${shot.file} ${kind} ${what}`) &&
        !kinds.has(`${shot.file} ${kind} ${/“(.*?)”/.exec(what)?.[1] ?? what}`),
    ),
  }));
}

export { troubleIn };

/** `src/Appearance.tsx, 2 lines`, for each file. */
export const writeSizes = (changes: readonly Change[]) =>
  changes.map((change) => {
    const { gone, come } = sizeOf(change);
    const lines = change.before === undefined ? `new, ${count(come, "line")}` : `-${gone} +${come}`;
    return [change.file, lines] as const;
  });

/** Writes `report.html` and `report.json` beside the two folders with pictures. */
export async function writeReports(
  root: string,
  folder: string,
  report: Omit<Report, "pictures">,
  hasPictures: boolean,
  data: object,
): Promise<readonly Compared[]> {
  mkdirSync(folder, { recursive: true });
  const [before, after] = [join(folder, "before"), join(folder, "after")];
  const pictures = hasPictures ? await comparePictures(root, { before, after }) : [];
  writeFileSync(join(folder, "report.html"), writeReport(folder, { ...report, pictures }));
  writeFileSync(join(folder, "report.json"), `${JSON.stringify(data, null, 2)}\n`);
  return pictures;
}
