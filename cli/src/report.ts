import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sha256 } from "./archive.ts";
import type { FileFinding } from "./check.ts";
import { everything, type NotLooked } from "./explore.ts";
import { type Held, heldText } from "./held.ts";
import type { Finding } from "./inspect.ts";
import { type Run, runText } from "./kept.ts";
import type { Place, Places } from "./places.ts";
import { type Exception, type ProjectFile, paths } from "./project.ts";
import { notOpened, ruleOf } from "./rules.ts";
import { count, list, short } from "./say.ts";

/** A finding as it is written into the report, for a program and for the text. */
export interface Entry {
  rule: string;
  level: "error" | "look";
  /** The page and the state, or nothing for something in a file. */
  on?: string;
  widths?: string;
  modes?: string;
  element: string;
  measured: string;
  required?: string;
  file?: string;
  line?: number;
  selector?: string;
  usedIn?: string;
  fix: string;
  picture?: string;
  /** Other places with the same cause. */
  also: string[];
  /** The addresses of all these places. */
  pages?: string[];
  /** The file came with the style and nobody has changed it. */
  ofStyle?: boolean;
  /** Why it is right here, from the file of the project. */
  excepted?: string;
}

export interface Report {
  /** 0 when nothing was found, 1 with errors, 2 when something was not looked at. */
  code: 0 | 1 | 2;
  verdict: string;
  entries: Entry[];
  notLooked: NotLooked[];
  /** What could not be opened, and somebody has opened by hand. The project says what was there. */
  byHand?: ByHand[];
  /** How many states were opened, and how many more things can be pressed that were not. */
  states?: { opened: number; left: number };
  /** Which pages were opened now, and which as an earlier check has found them. */
  run?: Run & { kinds: number };
  /** What was kept from the server while the pages were looked at. */
  held?: Held;
  /** What a change of style has not reached yet, said before everything else. */
  left?: string[];
  /** Why nobody could look for it. */
  unknown?: string;
  /** What to do now. */
  next?: string[];
}

type ByHand = NotLooked & { reason: string };

/** The place that an exception names for something that could not be opened. It is the same in every run. */
const placeOf = ({ what, shape, part }: NotLooked) => (part ? `${shape}, ${part}` : what);

/**
 * Parts what nobody has looked at from what somebody has opened by hand, as the project says with a reason. The place
 * has to be the whole one: who has opened a menu has not opened what an entry of it opens.
 */
export function openedByHand(notLooked: NotLooked[], project: ProjectFile) {
  const own = reasonsOf(project).exceptions.filter((one) => one.rule === notOpened);
  const rest: NotLooked[] = [];
  const byHand: ByHand[] = [];
  for (const one of notLooked) {
    const names = [placeOf(one), one.what];
    const reason = one.part && own.find(({ where }) => names.includes(where))?.reason;
    if (reason) byHand.push({ ...one, reason });
    else rest.push(one);
  }
  return { rest, byHand };
}

const at = (place: Place) => `${place.file}:${place.line}`;

/** The widths as a person would say them: "from 760 to 960". */
export function widthsOf(all: Set<number>): string {
  const sorted = [...all].sort((one, other) => one - other);
  const [first, last] = [sorted[0], sorted.at(-1)];
  return first === last ? `${first}px` : `${first} to ${last}px`;
}

/** What a change of style has not reached yet. It has a place of its own at the head of the report. */
const isLeft = ({ rule }: Entry) =>
  rule === "old-sheet" || rule === "old-component" || rule === "changed-style";

/** Whatever stands on a page after one of these may be wrong, so they come before everything else. */
const before = ["file-missing", "font-missing", "page-error"];

const order = (entry: Entry) =>
  [
    entry.excepted ? 3 : isLeft(entry) ? 0 : entry.level === "error" ? 1 : 2,
    before.includes(entry.rule) ? before.indexOf(entry.rule) : before.length,
  ] as const;

/** What the project says about its exceptions, without those that give no reason: they do not count. */
export function reasonsOf({ exceptions = [], samples = [] }: ProjectFile) {
  const has = (one: { reason?: string }) => Boolean(one.reason?.trim());
  const without = [
    ...exceptions.filter((one) => !has(one)).map((one) => `the exception for ${one.rule}`),
    ...samples.filter((one) => !has(one)).map((one) => `the page of samples ${one.at}`),
  ];
  return { exceptions: exceptions.filter(has), samples: samples.filter(has), without };
}

export function entriesOf(
  files: FileFinding[],
  pages: Finding[],
  places: Places | undefined,
  project: ProjectFile = {},
): Entry[] {
  const { exceptions, samples } = reasonsOf(project);
  const whyOf = (all: Exception[], words: string) =>
    all.find((one) => words.includes(one.where))?.reason;
  const why = (rule: string, words: string) =>
    whyOf(
      exceptions.filter((one) => one.rule === rule),
      words,
    );
  // The same words in one file are one cause.
  const grouped = new Map<string, FileFinding[]>();
  for (const one of files) {
    const key = `${one.rule} ${one.path} ${one.words}`;
    grouped.set(key, [...(grouped.get(key) ?? []), one]);
  }
  const inFiles = [...grouped.values()].flatMap(([first, ...more]): Entry[] => {
    if (!first) return [];
    const { level, fix } = ruleOf(first.rule);
    const excepted = why(first.rule, `${first.path}:${first.line} ${first.words}`);
    return [
      {
        rule: first.rule,
        level,
        element: first.words,
        measured: "",
        file: first.path,
        line: first.line,
        fix,
        also: more.map((one) => `line ${one.line}`),
        ...(excepted && { excepted }),
      },
    ];
  });
  const onPages = pages.flatMap((one): Entry[] => {
    const { level, fix, ofPage } = ruleOf(one.rule);
    const { cause } = one;
    const everywhere = why(
      one.rule,
      `${one.element} ${one.measured} ${cause.at?.file ?? ""} ${cause.selector ?? ""}`,
    );
    const pathOf = (address: string) => address.split(/[?#]/)[0]?.replace(/(.)\/$/, "$1");
    // An exception for one page says nothing about the others that have the same cause.
    const byReason = new Map<string | undefined, { names: string[]; pages: Set<string> }>();
    const inOrder = [...one.places].sort((a, b) => a[1].order - b[1].order);
    for (const [name, { address }] of inOrder) {
      const reason =
        everywhere ??
        why(one.rule, name) ??
        (ofPage && samples.find(({ at }) => pathOf(at) === pathOf(address))?.reason) ??
        undefined;
      const known = byReason.get(reason || undefined) ?? { names: [], pages: new Set() };
      known.names.push(name);
      byReason.set(reason || undefined, { ...known, pages: known.pages.add(address) });
    }
    const entry = {
      rule: one.rule,
      level,
      widths: widthsOf(one.widths),
      modes: list([...one.modes]),
      element: one.element,
      measured: one.measured,
      required: one.required,
      ...(cause.at && { file: cause.at.file, line: cause.at.line }),
      ...(cause.selector && { selector: short(cause.selector, 80) }),
      ...(cause.usedIn && { usedIn: at(cause.usedIn) }),
      fix: one.hint ? `${one.hint}. ${fix}` : fix,
      ...(cause.at && places?.isOfStyle(cause.at.file, sha256) && { ofStyle: true }),
    };
    return [...byReason].flatMap(
      ([
        excepted,
        {
          names: [on, ...also],
          pages,
        },
      ]) => (on ? { ...entry, on, also, pages: [...pages], ...(excepted && { excepted }) } : []),
    );
  });
  return [...inFiles, ...onPages].sort((one, other) => {
    const [a, b] = [order(one), order(other)];
    return a[0] - b[0] || a[1] - b[1];
  });
}

/** Writes the pictures, the whole report and what was opened into the folder that Git leaves out. */
export function write(root: string, report: Report, pages: Finding[], opened: string[]) {
  const folder = `${paths.out}/check`;
  rmSync(join(root, folder), { recursive: true, force: true });
  mkdirSync(join(root, folder), { recursive: true });
  let number = 0;
  for (const entry of report.entries) {
    const found = pages.find(
      (one) =>
        one.rule === entry.rule &&
        one.element === entry.element &&
        one.places.has(entry.on ?? "") &&
        one.measured === entry.measured,
    );
    if (!found?.picture) continue;
    number++;
    entry.picture = `${folder}/${String(number).padStart(2, "0")}-${entry.rule}.png`;
    writeFileSync(join(root, entry.picture), found.picture);
  }
  writeFileSync(join(root, folder, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(join(root, folder, "opened.txt"), `${opened.join("\n")}\n`);
}

const linesOf = (entry: Entry, number: number) => {
  const { rule, on, widths, modes, element, measured, required, file, line, selector, usedIn } =
    entry;
  const place = file ? `${file}:${line}${selector ? `  ${selector}` : ""}` : "";
  const also =
    entry.also.length > 0
      ? `. Also ${on ? "on" : "in"} ${list(entry.also.slice(0, 3))}${entry.also.length > 3 ? ` and ${entry.also.length - 3} more` : ""}`
      : "";
  return [
    `${number}. ${rule}${on ? `  ${on}  ${widths}, ${modes}` : `  ${place}`}`,
    `   ${element}`,
    measured && `   Measured: ${measured}. Required: ${required}`,
    on &&
      (place || usedIn) &&
      `   In ${place || usedIn}${usedIn && place ? `, used in ${usedIn}` : ""}${entry.ofStyle ? ". This file is as the style brought it: correct it in the copy" : ""}`,
    `   Fix: ${entry.fix}`,
    (entry.picture || also) &&
      `   ${entry.picture ? `Picture: ${entry.picture}` : ""}${entry.picture ? also : also.slice(2)}`,
  ]
    .filter(Boolean)
    .join("\n");
};

/**
 * What a change of style has not reached yet: in one sentence for the first line, and with every file. A page can pass
 * all measurements and still be the page of the interface before, so this comes first.
 */
function leftOf(open: Entry[], style: string): { first?: string; lines: string[] } {
  const by = (rule: string) => open.filter((one) => one.rule === rule);
  const [sheets, parts, changed] = [by("old-sheet"), by("old-component"), by("changed-style")];
  const before = "the interface before";
  const naming = by("old-style").filter(
    (one, index, all) => all.findIndex((other) => other.file === one.file) === index,
  );
  const are = (all: Entry[], one: string, more: string) => (all.length === 1 ? one : more);
  const unfinished = [
    ...(naming.length > 0
      ? [`${count(naming.length, "file")} ${are(naming, "names", "name")} something of it`]
      : []),
    ...(sheets.length > 0
      ? [`${count(sheets.length, "style sheet")} ${are(sheets, "has", "have")} rules of it`]
      : []),
    ...(parts.length > 0
      ? [
          `${count(parts.length, "component")} of it ${are(parts, "is", "are")} used where ${style} has a part`,
        ]
      : []),
  ];
  const touched = `${count(changed.length, "file")} of ${style} ${are(changed, "was", "were")} changed`;
  const all = [...unfinished, ...(changed.length > 0 ? [touched] : [])];
  // Only the first one names what "it" is.
  const said = list(all).replace(/\bit\b/, before);
  const file = (one: Entry) => one.file ?? "";
  const line = (rule: string, what: string, entries: Entry[], words = file) =>
    entries.length > 0
      ? [`- ${what}: ${entries.map(words).join(", ")}`, `  ${ruleOf(rule).fix}.`]
      : [];
  const lines = [
    ...line("old-style", `${count(naming.length, "file")} with names of ${before}`, naming),
    ...line("old-sheet", count(sheets.length, "style sheet"), sheets),
    ...line("old-component", count(parts.length, "component"), parts, (one) => one.element),
    ...line("changed-style", `${count(changed.length, "changed file")} of ${style}`, changed),
  ];
  return {
    ...(unfinished.length > 0
      ? { first: `The change to ${style} is not finished: ${said}.` }
      : changed.length > 0 && { first: `${touched} in the copy.` }),
    lines: unfinished.length > 0 ? ["Left from before the change of style:", ...lines] : lines,
  };
}

/** What nobody has looked at, and what to write for what somebody can open by hand. */
function notLookedText(all: Report["notLooked"]): string {
  const places = [...new Set(all.filter((one) => one.part).map(placeOf))].slice(0, 8);
  const [some, it] = places.length > 1 ? ["each of these", "each"] : ["it", "it"];
  return [
    "Not looked at, and so not passed:",
    ...all.slice(0, 8).map((one) => `- ${one.what}: ${short(one.why, 220)}`),
    ...(all.length > 8 ? [`- and ${all.length - 8} more`] : []),
    ...(places.length > 0
      ? [
          `When a control cannot be opened here, open ${some} by hand, in a large window and in a small one, in light and in dark. Correct what is wrong there. Then add ${it} to "exceptions" in ${paths.project}, with what you saw as the reason, and run \`livery check\` once more:`,
          ...places.map(
            (where) =>
              `  ${JSON.stringify({ rule: notOpened, where, reason: "how you opened it, and what you saw" })}`,
          ),
        ]
      : []),
  ].join("\n");
}

/** The report as text, with as much of it as somebody can work on at once. */
export function textOf(report: Report, most = 12): string {
  const open = report.entries.filter((one) => !one.excepted && !isLeft(one));
  const shown = open.slice(0, most);
  return [
    report.verdict,
    ...(report.run && runText(report.run, "check").length > 0
      ? [runText(report.run, "check").join("\n")]
      : []),
    ...(report.left ? [report.left.join("\n")] : []),
    ...shown.map((one, index) => linesOf(one, index + 1)),
    ...(open.length > shown.length
      ? [
          `${open.length - shown.length} more are in ${paths.out}/check/report.json. Correct these first: one cause often has several.`,
        ]
      : []),
    ...(report.notLooked.length > 0 ? [notLookedText(report.notLooked)] : []),
    ...(report.held && heldText(report.held).length > 0 ? [heldText(report.held).join("\n")] : []),
    ...(report.unknown ? [report.unknown] : []),
    ...(report.next ? [report.next.join("\n")] : []),
  ].join("\n\n");
}

/** What a check was called with. */
interface Call {
  only?: string[] | undefined;
  most?: number;
  url?: string | undefined;
}

export interface Coverage {
  files: boolean;
  pages?: {
    pages: number;
    states: number;
    /** Things that can be pressed and were not, because enough states were open. */
    left: number;
    held: Held;
    how: string;
  };
  run?: Run & { kinds: number };
  call?: Call;
}

/** The command as somebody can copy it. */
const callText = ({ only = [], most, url }: Call, ...more: string[]) =>
  `\`${[
    "livery check",
    ...only,
    ...more,
    ...(most ? ["--most", most === everything ? "all" : String(most)] : []),
    ...(url ? ["--url", url] : []),
  ].join(" ")}\``;

/** How much was not opened, when enough states were open. */
const cutText = (states: number, left: number) =>
  `${count(states, "state was", "states were")} opened, and ${left.toLocaleString("en")} more ${left === 1 ? "is" : "are"} known that ${left === 1 ? "was" : "were"} not`;

/** What to do now, as the last lines, because those are read. */
function nextOf(
  errors: number,
  { pages, run, call = {} }: Coverage,
  notLooked: NotLooked[],
): string[] {
  if (!pages || pages.pages === 0) return [];
  if (pages.left > 0)
    return [
      `Not finished: ${cutText(pages.states, pages.left)}. Those can have ${errors > 0 ? "more errors" : "errors"}, and bring still more states. Open all of them once before you correct the first error:`,
      `  ${callText({ ...call, most: everything })}`,
      `That takes longer than this run, so let it run in the background.${run ? " After it a check opens only the pages again on which a changed file has an effect." : ""}`,
    ];
  // Whoever has named pages knows that there are others.
  if (!run) return [];
  if (errors > 0)
    return [
      `Not finished: ${count(errors, "error is", "errors are")} open. Correct ${errors === 1 ? "it" : "them"}, build again when the application is a built version, and check once more. It opens only the pages again on which a changed file has an effect:`,
      `  ${callText(call)}`,
    ];
  if (run.over.length > 0)
    return [
      `Not finished: no error is open, and ${count(run.over.length, "kind of page was", "kinds of pages were")} not opened since the source has changed. Check all of them once:`,
      `  ${callText(call, "--again")}`,
    ];
  const controls = notLooked.filter((one) => one.part);
  const byHand = new Set(controls.map(placeOf)).size;
  if (byHand > 0)
    return [
      `Not finished: no error is open, and ${count(byHand, "control")} could not be opened. Open ${byHand === 1 ? "it" : "each"} by hand, and add the exception that stands above to "exceptions" in ${paths.project}, with what you saw as the reason. Then check once more${controls.length === notLooked.length ? ", and it ends with 0" : ""}:`,
      `  ${callText(call)}`,
    ];
  return [];
}

/** Puts the findings and what was looked at together, and says in one line how it stands. */
export function reportOf(
  entries: Entry[],
  coverage: Coverage,
  notLooked: NotLooked[],
  {
    style = "",
    isUnknown = false,
    byHand = [],
  }: { style?: string; isUnknown?: boolean; byHand?: ByHand[] } = {},
): Report {
  const { files, pages, run, call = {} } = coverage;
  const open = entries.filter((one) => !one.excepted);
  const { first, lines } = leftOf(open, style);
  const errors = open.filter((one) => one.level === "error").length;
  const looks = open.length - errors;
  const excepted = entries.length - open.length + byHand.length;
  // Nothing is found where nothing is looked at, and that is not the same as in order.
  const isUnseen = pages?.pages === 0;
  const isOver = (run?.over.length ?? 0) > 0;
  const code = errors > 0 ? 1 : notLooked.length > 0 || isUnseen || isOver ? 2 : 0;
  const counted = [
    errors > 0
      ? count(errors, "error")
      : isUnseen
        ? "No page of the application was seen"
        : code === 2
          ? "Nothing found where it was looked"
          : "No errors",
    looks > 0 && `${looks} to look at`,
    excepted > 0 && `${excepted} excepted with a reason`,
  ].filter(Boolean);
  const looked = pages
    ? `Looked at ${files ? "the source, " : ""}${count(pages.pages, "page")} and ${count(pages.states, "state")}, at 28 widths from 360 to 1440 and as a phone, in light and dark (${pages.how}).`
    : "Looked at the source alone.";
  const left = pages?.left ?? 0;
  // The number of errors in a part reads like that of the whole, so this stands before it.
  const cut =
    left > 0 && pages
      ? `Not complete: ${cutText(pages.states, left)}. ${errors > 0 ? "The number of errors is that of the opened ones alone" : "Whether the others have errors is not known"}. This opens all: ${callText({ ...call, most: everything })}. `
      : "";
  const others = notLooked.length - (left > 0 ? 1 : 0);
  const next = nextOf(errors, coverage, notLooked);
  return {
    code,
    verdict: `${first ? `${first} ` : ""}${cut}${counted.join(", ")}. ${looked}${others > 0 ? ` ${others} not looked at.` : ""}`,
    entries,
    notLooked,
    ...(byHand.length > 0 && { byHand }),
    ...(pages && { states: { opened: pages.states, left }, held: pages.held }),
    ...(run && { run }),
    ...(lines.length > 0 && { left: lines }),
    ...(isUnknown && {
      unknown: `Git does not have the interface before the change to ${style}, so nobody looked for what is left of its style sheets and components.`,
    }),
    ...(next.length > 0 && { next }),
  };
}
