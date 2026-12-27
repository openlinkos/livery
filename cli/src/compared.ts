import { existsSync } from "node:fs";
import { join } from "node:path";
import { type Compared, compareAll, type Item, isThere, type Layer, spotsText } from "./compare.ts";
import { type Dropped, drop, markBack, readDropped, today } from "./dropped.ts";
import { readJson } from "./files.ts";
import { flowsPath, mustBeWhole, readFlows, sumOf } from "./flows.ts";
import { gather } from "./gather.ts";
import { compare as compareNames, lostText } from "./inventory.ts";
import { stylesOf } from "./plan.ts";
import { paths, self, write } from "./project.ts";
import { entered, readRecord, type Said, walkAll } from "./record.ts";
import { count, UserError } from "./say.ts";
import { namesOf, type Recorded, summaryOf } from "./summary.ts";

const resultPath = `${paths.out}/compare.json`;
const answersPath = `${paths.record}/answers.json`;
const namesPath = `${paths.out}/names.txt`;
/** How many things are printed at once. More are read by nobody. */
const most = 20;

interface Answer {
  how: "found" | "dropped";
  why: string;
  on: string;
}
type Answers = Record<string, Answer>;

interface Result extends Compared {
  from: string;
  to: string;
  recorded: string;
  pages: number;
  notLooked: Recorded["notLooked"];
  /** What an earlier change left out: there again, or still not there. */
  back: string[];
  still: string[];
  names: number;
}

const readAnswers = (root: string): Answers =>
  existsSync(join(root, answersPath)) ? readJson<Answers>(join(root, answersPath)) : {};

export interface CompareWishes {
  url?: string | undefined;
  most?: number | undefined;
  /** Items that are left out on purpose. */
  drop?: string[] | undefined;
  /** Items that are there, in another place or in another form. */
  found?: string[] | undefined;
  why?: string | undefined;
}

/** Compares the interface as it is now with the record, or takes an answer to what it asked. */
export async function compared(root: string, wishes: CompareWishes): Promise<Said> {
  const record = readRecord(root);
  if (wishes.drop?.length || wishes.found?.length) return answer(root, record, wishes);
  const flows = readFlows(root);
  if (!flows) throw new UserError(`${flowsPath} is gone. Take it back from Git.`);
  mustBeWhole(flows);
  const sums = new Map(flows.flows.map((one) => [one.goal, sumOf(one)]));
  const changed = [...new Set(record.flows.map((one) => one.goal))].filter(
    (goal) => sums.get(goal) !== record.flows.find((one) => one.goal === goal)?.sum,
  );
  if (changed.length > 0)
    throw new UserError(
      `The goal, the start, the width or the end of a flow is another one than in the record: ${changed.map((one) => `"${one}"`).join(", ")}. Take them back from Git. Only the steps may change.`,
    );

  const { folders, source, beside, current } = stylesOf(root);
  const gathered = await gather(root, {
    url: wishes.url,
    source,
    style: folders,
    most: wishes.most,
    first: Object.fromEntries(record.pages.map((one) => [one, record.shapes[one] ?? one])),
    known: record.submits.map((one) => one.button),
    pictures: `${paths.out}/after`,
  });
  const summary = summaryOf(gathered);
  const walked = await entered(root, wishes.url, (enter, below) => walkAll(enter, below, flows));
  const own = beside ?? current;
  const names = compareNames(record.names, namesOf(gathered));
  write(root, namesPath, `${lostText(names)}\n`);
  const earlier = readDropped(root).filter((one) => !one.back && one.signs?.length);
  const back = markBack(root, (one) => Boolean(one.signs?.every((it) => isThere(it, summary))));
  const result: Result = {
    ...compareAll(
      record,
      summary,
      walked.map((one) => ({ ...one, sum: "" })),
    ),
    from: record.from,
    to: own ? `${own.manifest.name} ${own.manifest.version}` : "the interface",
    recorded: record.on,
    pages: gathered.pages.length,
    notLooked: gathered.notLooked,
    back: back.map((one) => one.what),
    still: earlier.filter((one) => !back.includes(one)).map((one) => one.what),
    names: names.length,
  };
  write(root, resultPath, result);
  return report(result, readAnswers(root));
}

/** Writes an answer down. The browser is not opened for it. */
function answer(root: string, record: Recorded, { drop: gone, found, why }: CompareWishes): Said {
  if (!existsSync(join(root, resultPath)))
    throw new UserError(`Nothing was compared yet, so there is nothing to answer: ${self} compare`);
  const result = readJson<Result>(join(root, resultPath));
  const said = why?.trim() ?? "";
  if (said.length < 8)
    throw new UserError(
      'Say it in a sentence that somebody understands who was not here: --why "The new list says it in the head of each group".',
    );
  const answers = readAnswers(root);
  for (const [how, ids] of [
    ["dropped", gone ?? []],
    ["found", found ?? []],
  ] as const)
    for (const id of ids) {
      const item = result.items.find((one) => one.id === id);
      if (!item)
        throw new UserError(
          `${id} is nothing that the last comparison asked about. Compare again: ${self} compare`,
        );
      if (item.layer === "flows")
        throw new UserError(
          `"${item.what}" is a flow, and no answer stands in for it. Correct the interface, or its steps in ${flowsPath}.`,
        );
      answers[id] = { how, why: said, on: today() };
      if (how === "dropped") {
        const entry: Dropped = {
          id,
          what: item.what,
          ...(item.needs && { needs: item.needs }),
          where: [spotsText(item.where)],
          why: said,
          ...(item.signs && { signs: item.signs }),
          from: record.from,
          to: result.to,
          on: today(),
        };
        drop(root, entry);
      }
    }
  write(root, answersPath, answers);
  return report(result, answers);
}

const headOf: Record<Layer, string> = {
  wiring: "Wiring",
  flows: "Flows",
  facts: "Facts and capabilities",
};

function report(result: Result, answers: Answers): Said {
  const { there, items, differences, notLooked } = result;
  const isOpen = (one: Item) => !answers[one.id] && one.state !== "moved";
  const lineOf = (layer: Layer) => {
    const own = items.filter((one) => one.layer === layer);
    const many = (has: (one: Item) => boolean) => own.filter(has).length;
    const parts: [number, string][] = [
      [there[layer], "still there"],
      [many((one) => one.state === "moved" && !answers[one.id]), "on another page now"],
      [many((one) => answers[one.id]?.how === "found"), "found by hand"],
      [many((one) => answers[one.id]?.how === "dropped"), "dropped with a reason"],
      [
        many((one) => isOpen(one) && one.state !== "unseen"),
        layer === "facts" ? "without an answer" : "lost",
      ],
      [many((one) => isOpen(one) && one.state === "unseen"), "not compared"],
    ];
    const shown = parts.filter(([number], at) => number > 0 || at === 0 || at === 4);
    return `${headOf[layer]}: ${shown.map(([number, words]) => `${number} ${words}`).join(", ")}.`;
  };
  const order = (one: Item) =>
    ["flows", "wiring", "facts"].indexOf(one.layer) * 10 +
    ["gone", "elsewhere", "unseen"].indexOf(one.state);
  const open = items.filter(isOpen).sort((one, other) => order(one) - order(other));
  const shown = open.slice(0, most);
  const lost = open.filter((one) => one.state !== "unseen");
  const unseen = open.filter((one) => one.state === "unseen");
  const textOf = (one: Item) => {
    const now =
      one.now.length > 0 ? ` Other pages have it: ${one.now.slice(0, 4).join(", ")}.` : "";
    const where = one.where.length > 0 ? ` It was on ${spotsText(one.where)}.` : "";
    return one.state === "unseen"
      ? `  ${one.id}  Not compared: ${one.what}.${where} ${one.why ?? ""}.`
      : `  ${one.id}  ${one.what}.${where}${now}`;
  };
  const code = lost.length > 0 ? 1 : unseen.length + notLooked.length > 0 ? 2 : 0;
  const words = [
    `${result.to} beside the record of ${result.from} from ${result.recorded}: ${count(result.pages, "page")}, at 1440 and at 390.`,
    lineOf("wiring"),
    lineOf("flows"),
    lineOf("facts"),
    ...(shown.length > 0
      ? [
          "",
          open.length > shown.length
            ? `The first ${shown.length} of ${open.length} that need an answer:`
            : `${open.length === 1 ? "This needs" : `These ${open.length} need`} an answer:`,
          ...shown.map(textOf),
          "",
          "Bring each of them back. Where that is not right, say so once, and it is not asked again:",
          `  ${self} compare --found <id> --why "where it is now, or how you tried it"`,
          `  ${self} compare --drop <id> --why "the reason"    (kept in ${paths.dropped} for the next change of style)`,
          ...(lost.some((one) => one.layer === "wiring")
            ? [
                "A style never takes away a link, a field or what a form does. Drop one of these only when the person has said so.",
              ]
            : []),
        ]
      : []),
    ...(differences.length > 0
      ? ["", `Different, and nothing is lost by it: ${differences.join("; ")}.`]
      : []),
    ...(result.back.length > 0
      ? [
          "",
          `An earlier change had left this out, and it is there again: ${result.back.join("; ")}.`,
        ]
      : []),
    ...(result.still.length > 0
      ? [
          "",
          `An earlier change left this out, and it is still not there: ${result.still.slice(0, 5).join("; ")}${result.still.length > 5 ? ` and ${result.still.length - 5} more` : ""}.`,
        ]
      : []),
    ...(notLooked.length > 0
      ? [
          "",
          `Could not be opened: ${notLooked
            .slice(0, 5)
            .map((one) => `${one.what} (${one.why})`)
            .join("; ")}${notLooked.length > 5 ? ` and ${notLooked.length - 5} more` : ""}.`,
        ]
      : []),
    "",
    `Pictures: ${paths.out}/before and ${paths.out}/after. ${count(result.names, "name")} of buttons, headings and texts ${result.names === 1 ? "is" : "are"} not where ${result.names === 1 ? "it was" : "they were"}: ${namesPath}. Read that only when you look for something.`,
    ...(code === 0
      ? [`Everything has an answer. Next: ${self} check, then ${self} look.`]
      : code === 2 && shown.length === 0
        ? ["Nothing is lost as far as it was seen. What could not be opened is not compared."]
        : []),
  ].join("\n");
  return { words, code, data: { ...result, answers } };
}
