import { join } from "node:path";
import { leftBefore } from "./before.ts";
import { NotLooked, openBrowser, runningOf } from "./browser.ts";
import { checkFiles } from "./check.ts";
import { type Explored, explore } from "./explore.ts";
import { Inspector } from "./inspect.ts";
import { Places } from "./places.ts";
import { type Lock, paths, readProject, writeIgnore } from "./project.ts";
import {
  entriesOf,
  keepOpen,
  openedByHand,
  openPages,
  type Report,
  reasonsOf,
  reportOf,
  write,
} from "./report.ts";
import { routesOf } from "./routes.ts";
import { styleAt } from "./styles.ts";

export interface CheckOptions {
  url?: string | undefined;
  /** Only these addresses. */
  only?: string[] | undefined;
  /** Only the pages on which an earlier check found something, and the source. */
  again?: boolean | undefined;
  /** The source alone, without a browser. */
  files?: boolean | undefined;
  most?: number | undefined;
}

/** Values in which text is written, for a finding to name one that would do. */
const inks = ["text", "text-with", "text-naming", "text-waiting"];

/** Says every now and then how far it is, beside the report, so that nobody takes a long check for a stuck one. */
function telling() {
  let last = Date.now();
  return (done: number, waiting: number) => {
    if (Date.now() - last < 15_000 || waiting === 0) return;
    last = Date.now();
    console.error(`${done} pages and states looked at, ${waiting} more are known.`);
  };
}

/** Holds the source and the running pages of a project to every rule. */
export async function checkProject(
  root: string,
  lock: Lock,
  { url, only: named, again, files, most }: CheckOptions,
): Promise<Report> {
  const open = again ? openPages(root) : [];
  const only = open.length > 0 ? open : named;
  const project = readProject(root);
  const { manifest } = styleAt(join(root, lock.path));
  const noReason = reasonsOf(project).without.map((what) => ({
    what,
    why: `it has no reason in ${paths.project}, so it does not count`,
  }));
  const { found: left, isUnknown } = named ? { found: [] } : leftBefore(root, lock);
  const inFiles = named ? [] : [...left, ...checkFiles(root, lock)];
  const change = { style: manifest.name, ...(isUnknown && { isUnknown }) };
  if (files)
    return reportOf(entriesOf(inFiles, [], undefined, project), { files: true }, noReason, change);
  const unsure: string[] = [];
  let running: Awaited<ReturnType<typeof runningOf>> | undefined;
  try {
    const browser = await openBrowser(root, only?.length);
    try {
      running = await runningOf(root, url, project);
      const places = new Places(root, lock, lock.source);
      const inspector = new Inspector({
        browser,
        places,
        values: inks.flatMap((one) => manifest.values[one] ?? []),
        mainAction: manifest.promises?.mainAction,
        style: manifest.name,
        fonts: (manifest.fonts ?? []).map((one) => one.family),
      });
      const explored: Explored = await explore({
        browser,
        url: running.url,
        routes: routesOf(root, lock.source, [lock.path]),
        ...(project.states && { states: project.states }),
        ...(project.skip && { skip: project.skip }),
        ...(project.signIn && { signIn: project.signIn }),
        ...(project.reads && { reads: project.reads }),
        ...(project.writes && { writes: project.writes }),
        ...(only && { only }),
        ...(most && { most }),
        firstVisit: true,
        read: (opened, device) => inspector.read(opened, device),
        look: (stop) => inspector.look(stop),
        note: (words) => unsure.push(words),
        tell: telling(),
      });
      const pages = inspector.found;
      const entries = entriesOf(inFiles, pages, places, project);
      const { rest, byHand } = openedByHand(explored.notLooked, project);
      const notLooked = [
        ...rest,
        ...noReason,
        ...unsure.sort().map((one) => ({ what: "a state of project.json", why: one })),
      ];
      if (explored.pages.length === 0 && explored.notLooked.length === 0)
        notLooked.unshift({
          what: "the pages",
          why: `${running.url} led to none. Look at \`skip\` in ${paths.project}, or name an address: \`livery check /orders\``,
        });
      const report = reportOf(
        entries,
        { files: !named, again: open.length > 0, pages: { ...explored, how: running.how } },
        notLooked,
        { ...change, byHand },
      );
      writeIgnore(root);
      write(root, report, pages, explored.opened);
      keepOpen(root, entries, only);
      return report;
    } finally {
      await browser.close();
    }
  } catch (error) {
    if (!(error instanceof NotLooked)) throw error;
    return reportOf(
      entriesOf(inFiles, [], undefined, project),
      { files: true },
      [{ what: "the pages", why: error.message }, ...noReason],
      change,
    );
  } finally {
    running?.stop();
  }
}
