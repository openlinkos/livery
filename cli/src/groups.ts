import { sha256 } from "./archive.ts";
import type { Item } from "./compare.ts";
import { count, list, short } from "./say.ts";
import { shapesIn, widthIn } from "./summary.ts";

/**
 * Why something is not there, as far as a rule can tell it. Things with the same `kind` and the same `of` have one
 * cause, or are put right in one place. What no rule knows has none and stays by itself.
 */
export interface Cause {
  kind:
    | "required"
    | "ticks"
    | "form"
    | "fields"
    | "takes"
    | "query"
    | "links"
    | "sends"
    | "covered"
    | "stops"
    | "around"
    | "page"
    | "data"
    | "renamed"
    | "locked"
    | "unseen";
  of: string;
  /** How it is called among the others of its group, such as the label of a field in its quotes. */
  name: string;
  /** The form that it belongs to, and the page on which that form is now. */
  form?: string;
  on?: string;
  /** Where the words of the form stand in the source: "src/orders.tsx:40". */
  at?: string;
  /** Of a field that had to be filled in: what came of the form while it was empty. Nothing when nobody has tried. */
  empty?: "sent" | "held";
  /** The choices of the form. A field can come with one of their options alone. */
  choices?: string[];
  /** The form that was compared, when the one of before is not there. */
  like?: string;
  /** What the page said when the form was sent now and nothing went out. */
  said?: string;
  /** The control in which something may have to be ticked and could not be, when nothing went out. */
  stopped?: string;
  /** Records that the data has now, where the one that `name` says is not there any more. */
  others?: string[];
}

export interface Group {
  /** The same in every run. An answer with it is one for everything in it that is open. */
  id: string;
  kind: Cause["kind"];
  /** What is the matter, with how many things have it. */
  what: string;
  /** Their ids. */
  items: string[];
  /** The pages on which to look, those with the most of it first. */
  pages: string[];
  /** Places in the source where a form of it is written. */
  at: string[];
}

/** Of what has such a cause nobody can say whether it is there. */
export const isUnseen = (kind: Cause["kind"]) =>
  ["data", "renamed", "locked", "unseen"].includes(kind);

const keyOf = ({ kind, of }: Cause) => `${kind} ${of}`;
const idOf = (key: string) =>
  `g${BigInt(`0x${sha256(Buffer.from(key)).slice(0, 12)}`)
    .toString(36)
    .slice(0, 4)}`;

/** The first of them, and how many more there are. One more is named as well, because that is as short. */
const someOf = (all: string[], most = 3) =>
  all.length > most + 1
    ? `${all.slice(0, most).join(", ")} and ${all.length - most} more`
    : list(all);
const once = <One>(all: (One | undefined)[]) => [
  ...new Set(all.filter((one) => one !== undefined)),
];

/** The things of a group by the form that they belong to, the form with the most of them first. */
function byForm(all: Cause[]): Cause[][] {
  const forms = new Map<string, Cause[]>();
  for (const one of all) {
    const key = `${one.form} ${one.on}`;
    forms.set(key, [...(forms.get(key) ?? []), one]);
  }
  return [...forms.values()].sort((one, other) => other.length - one.length);
}

/** What is the matter with all of them, in one sentence without its full stop. */
function whatOf(items: Item[], causes: [Cause, ...Cause[]]): string {
  const many = items.length;
  const [first] = causes;
  switch (first.kind) {
    case "required":
      return first.of === "sent"
        ? `${many} fields had to be filled in, and their form is sent without them now`
        : `${many} fields that had to be filled in are not marked as required any more`;
    case "ticks":
      return `${many} lists needed something ticked in them, and their form is sent with nothing ticked now`;
    case "form":
      return `The form "${first.form}" of ${first.on} was not found. ${many} things of it are missing`;
    case "fields":
      return `${many} fields are not in the form "${first.form}" on ${first.on} any more`;
    case "takes":
      return `${many} fields ${first.of}`;
    case "query":
      return `${many} addresses are not reached any more with what stood after their question mark. Their pages are there`;
    case "links":
      return `Nothing leads to ${many} addresses like ${first.of} any more`;
    case "sends":
      return `${first.of}, on ${many} pages`;
    case "covered":
      return `${many} flows stop on ${first.on} at ${first.name}, because no pointer gets to a button`;
    case "stops":
      return `"${first.form}" stops at ${list(causes.map((one) => one.name))} in the same way`.replace(
        /at (\d+) and (\d+)/,
        "at $1 and at $2",
      );
    case "around":
      return `${many} things that stood around the pages are not there everywhere`;
    case "page":
      return `${many} things are not on ${first.of} any more`;
    case "data":
      return `${many} things have the names of records of ${first.of} that the data does not have now`;
    case "renamed":
      return `${many} flows name records in their steps that the data does not have now`;
    case "locked":
      return `${many} flows begin or end at records that the data does not have now`;
    case "unseen":
      return `${many} things could not be compared: ${first.of}`;
  }
}

/**
 * Puts together what has one cause. The largest group comes first, and what could not be compared last. A cause that
 * only one thing has makes no group.
 */
export function groupsOf(items: Item[]): { groups: Group[]; single: Item[] } {
  const byKey = new Map<string, Item[]>();
  for (const one of items)
    if (one.cause) byKey.set(keyOf(one.cause), [...(byKey.get(keyOf(one.cause)) ?? []), one]);
  const groups = [...byKey].flatMap(([key, own]): Group[] => {
    const causes = own.flatMap((one) => one.cause ?? []);
    const [first, ...more] = causes;
    if (!first || own.length < 2) return [];
    const isOfForms = ["required", "ticks", "takes"].includes(first.kind);
    const pages = isOfForms
      ? once(byForm(causes).map(([one]) => one?.on))
      : once([...causes.map((one) => one.on), ...own.flatMap((one) => shapesIn(one.where))]);
    return [
      {
        id: idOf(key),
        kind: first.kind,
        what: whatOf(own, [first, ...more]),
        items: own.map((one) => one.id),
        pages,
        at: once(byForm(causes).map(([one]) => one?.at)),
      },
    ];
  });
  const isLast = ({ kind }: Group) => Number(isUnseen(kind));
  groups.sort((one, other) => isLast(one) - isLast(other) || other.items.length - one.items.length);
  const inGroup = new Set(groups.flatMap((one) => one.items));
  return { groups, single: items.filter((one) => !inGroup.has(one.id)) };
}

/** What a report says of the project beside what was compared. */
export interface Around {
  /** How a field of the style says that it has to be filled in, or how this project gets a style whose field can. */
  required?: string;
  /** The pictures of a page, before and after. */
  picturesOf?: (shape: string, width: number) => string | undefined;
}

/** What was seen of forms while fields that had to be filled in were empty. */
function emptyText(causes: Cause[]): string {
  const held = causes.filter((one) => one.empty === "held").length;
  const others = causes.length - held;
  if (held === 0) return "Whether the forms still refuse them was not seen.";
  // Several can have been empty at once, and then nobody knows which of them has held the form.
  if (others === 0)
    return "The form did not go out while they were empty. Which of them it still asks for was not seen.";
  return `The form did not go out while ${held} of them ${held === 1 ? "was" : "were"} empty. Whether it still refuses the other ${others === 1 ? "one" : others} was not seen.`;
}

/** What stands under the head of a group: examples, where it is, and what to do about it. `most` is for the examples. */
export function groupLines(
  { kind, items: ids, pages }: Group,
  items: Item[],
  { required, picturesOf }: Around = {},
  most = 3,
): string[] {
  const own = items.filter((one) => ids.includes(one.id));
  const causes = own.flatMap((one) => one.cause ?? []);
  const [first] = causes;
  if (!first) return [];
  const names = (all: Cause[]) => someOf(once(all.map((one) => one.name)), most);
  const source = (all: Cause[]) => {
    const [at] = once(all.map((one) => one.at));
    return at ? `. Most likely in ${at}` : "";
  };
  const forms = byForm(causes);
  const shown = Math.max(5, most);
  const rest = forms.slice(shown);
  const inForms = [
    ...forms
      .slice(0, shown)
      .map(
        (all) =>
          `${all.length} in ${all[0]?.form ? `"${all[0].form}"` : "the fields"} on ${all[0]?.on}: ${names(all)}${source(all)}`,
      ),
    ...(rest.length > 0 ? [`${rest.flat().length} in ${count(rest.length, "other form")}`] : []),
  ];
  const where = own.flatMap((one) => one.where);
  switch (kind) {
    case "required":
      return [
        ...inForms,
        ...(first.of === "sent" ? [] : [emptyText(causes)]),
        `Do: ${required ?? "mark each of them as required again."}`,
      ];
    case "ticks":
      return [
        ...inForms,
        "Do: let each form go out only when something is ticked in the list, and let it say so when nothing is.",
      ];
    case "form":
      return [
        `${names(causes)}. The form that is most like it was compared, which is "${first.like}"${source(causes)}`,
        "Do: open it by hand, for the same record when its title names one. When it does not open any more, or lacks something, bring that back. Otherwise answer.",
      ];
    case "fields": {
      const choices = once(causes.flatMap((one) => one.choices ?? [])).map((one) => `"${one}"`);
      return [
        `${names(causes)}${source(causes)}`,
        ...(choices.length > 0
          ? [
              `${someOf(choices, 4)} ${choices.length > 1 ? "are choices" : "is a choice"} in it. A field can come with one option alone.`,
            ]
          : []),
        `Do: open the form by hand${choices.length > 0 ? " and try each option" : ""}. Bring back every field that is not there, and answer when all of them are.`,
      ];
    }
    case "takes":
      return [
        ...inForms,
        "Do: give each the control that it had. When everything that could be put in can still be put in, answer with that.",
      ];
    case "query":
      return [
        someOf(
          causes.map((one) => one.name),
          Math.max(most, 9),
        ),
        "Something that was pressed or chosen on these pages led there. Nothing that was tried now leads there.",
        "Do: choose the same on each page by hand and look at the address. Where it does not change, write what was chosen into it again, under the same name.",
      ];
    case "links":
      if (where.length === 0)
        return [
          `${someOf(
            causes.map((one) => one.name),
            most,
          )}. Something that was pressed led there. Nothing that was tried now leads there`,
          "Do: go there by hand from the page above it. Where that is not possible any more, bring it back.",
        ];
      return [
        `${someOf(
          causes.map((one) => one.name),
          most,
        )}, on ${someOf(shapesIn(where), 4)}`,
        "Do: bring the link back on these pages.",
      ];
    case "sends":
      return [
        `On ${someOf(shapesIn(where), 6)}${source(causes)}`,
        ...(first.said ? [`Nothing went out. The page said: ${first.said}`] : []),
        ...(first.stopped ? [first.stopped] : []),
        `Do: fill the form in by hand and send it.${first.said ? " It can ask for something that was not filled in." : ""} When it does not send this, bring that back. Otherwise answer.`,
      ];
    case "covered":
      return [
        `${someOf(once(causes.map((one) => `"${one.form}"`)), 6)}. Something lies over the button, or it is outside of the window`,
        `Do: open ${first.on} at ${first.name} and make the buttons of it reachable.`,
      ];
    case "stops":
      return [
        own[0]?.what.replace(/^.*? cannot be done at \d+: /, "") ?? "",
        "Do: bring back what the step needs, or correct the step when the way is another one now.",
      ];
    case "around":
      return [
        ...own.slice(0, Math.max(5, most)).map((one) => short(one.what, 150)),
        "Do: look at the frame of the pages. It is one part of the source for all of them.",
      ];
    case "page": {
      const pictures = picturesOf?.(first.of, Math.max(...where.map(widthIn)));
      return [
        ...own.slice(0, Math.max(6, most)).map((one) => short(one.what, 150)),
        ...(own.length > Math.max(6, most) ? [`and ${own.length - Math.max(6, most)} more`] : []),
        `Do: ${pictures ? `lay ${pictures} side by side` : `open ${pages[0]} in both interfaces`}, and bring back what is missing.`,
      ];
    }
    case "data": {
      const now = first.others ?? [];
      return [
        `${names(causes)}. ${now.length > 0 ? `Now there ${now.length > 1 ? "are" : "is"} ${list(now.map((one) => `"${one}"`))}, for example` : "The list is empty now"}`,
        someOf(
          own.map((one) => `${short(one.what, 80)}${placeOf(one)}`),
          most,
        ),
        now.length > 0
          ? "Do: look at whether the same is there for the records of now, and answer with their names. Or compare with the data of the record."
          : "Do: compare with the data of the record. Without any record nobody can see it.",
      ];
    }
    case "renamed":
    case "locked":
      return [
        `${names(causes)}, in ${someOf(once(causes.map((one) => `"${one.form}"`)), 6)}`,
        kind === "renamed"
          ? "Do: write the names of records that the data has now into the steps. Or compare with the data of the record."
          : "Do: compare with the data of the record. The start and the end of a flow stay as they were.",
      ];
    case "unseen":
      return [
        someOf(
          own.map((one) => `${short(one.what, 80)}${placeOf(one)}`),
          most,
        ),
        "Do: look at each by hand in both interfaces, and answer with what you saw.",
      ];
  }
}

const placeOf = ({ where }: Item) =>
  where.length > 0
    ? ` on ${someOf(shapesIn(where), 2)}${new Set(where.map(widthIn)).size === 1 ? ` at ${where.map(widthIn)[0]}` : ""}`
    : "";
