import { sha256 } from "./archive.ts";
import { type Behind, type Gone, saidIn } from "./behind.ts";
import { isAround } from "./facts.ts";
import type { Flow } from "./flows.ts";
import type { Submit } from "./gather.ts";
import type { Cause } from "./groups.ts";
import { list, short } from "./say.ts";
import {
  type FieldKept,
  type FormKept,
  isSameLabel,
  plain,
  type Recorded,
  type Spot,
  type Summary,
  saidStill,
  shapeIn,
  shapesIn,
  targetOf,
  widthIn,
} from "./summary.ts";
import { whatOf } from "./uses.ts";

export type Layer = "wiring" | "flows" | "facts";
/**
 * `gone`: it is nowhere. `elsewhere`: other pages show it, and did so before or were not opened before. `moved`: a page
 * shows it that was opened before and did not. `unseen`: it could not be compared, which is not the same as being there.
 */
export type State = "gone" | "elsewhere" | "moved" | "unseen";

export interface Item {
  /** The same in every run, so that an answer stays with it. */
  id: string;
  layer: Layer;
  state: State;
  what: string;
  where: Spot[];
  /** Pages that show it now. */
  now: string[];
  /** What to do about something that could not be compared. */
  why?: string;
  /** The capability of a style that it needs. */
  needs?: string;
  /** What shows that it is there, so that a later change can find it again. See `isThere`. */
  signs?: string[];
  /** Why it is not there, as far as a rule can tell it. See `groupsOf`. */
  cause?: Cause;
}

export interface Compared {
  /** How many things of each layer are as they were. */
  there: Record<Layer, number>;
  items: Item[];
  /** What is different and takes nothing away. */
  differences: string[];
}

/** Short, and the same for the same thing in every run. What could not be opened is of no layer. */
export const idOf = (layer: Layer | "opened", key: string) =>
  `${layer[0]}${BigInt(`0x${sha256(Buffer.from(key)).slice(0, 12)}`)
    .toString(36)
    .slice(0, 4)}`;

/** "/orders and /invoices/:one at 390" */
export function spotsText(spots: Spot[], most = 4): string {
  const byWidths = new Map<string, string[]>();
  for (const shape of shapesIn(spots)) {
    const widths = spots.filter((one) => shapeIn(one) === shape).map(widthIn);
    const key = [...new Set(widths)].sort((one, other) => other - one).join(" and ");
    byWidths.set(key, [...(byWidths.get(key) ?? []), shape]);
  }
  return [...byWidths]
    .map(([widths, all]) => {
      const some = all.length > most ? [...all.slice(0, most), `${all.length - most} more`] : all;
      return `${list(some)}${widths.includes("and") ? "" : ` at ${widths}`}`;
    })
    .join(", ");
}

/** How well two forms fit each other, by what one fills in there. */
function likeness(one: FormKept, other: FormKept): number {
  const same = one.fields.filter(
    (it) => fieldIn(other.fields, it.label) || renamedIn(one, other, it) || asBoxes(other, it),
  ).length;
  const sameButton = one.button && plain(one.button) === plain(other.button);
  const samePlace = shapesIn(one.on).some((it) => shapesIn(other.on).includes(it));
  return same * 2 + (sameButton ? 1.5 : 0) + (samePlace ? 1 : 0);
}

/** The same request with everything that it carried before. */
function requestIn(sends: string[], one: string): string | undefined {
  const [request, names = ""] = one.split(" with ");
  return sends.find((it) => {
    const [own, more = ""] = it.split(" with ");
    const has = more.split(", ");
    return own === request && names.split(", ").every((name) => has.includes(name));
  });
}
const sendsAll = (sends: string[], before: string[]) =>
  before.length > 0 && before.every((one) => sends.includes(one) || requestIn(sends, one));

/**
 * A form with what the other width shows of it. A phone can have only one of the filters on the page and the others
 * behind a button, so the form has another button there, or none. Two forms that one width shows together are two.
 */
function wholeOf(one: FormKept, all: FormKept[]): FormKept {
  const rest = all.filter(
    (other) =>
      plain(one.title) !== "" &&
      plain(other.title) === plain(one.title) &&
      shapesIn(other.on).some((it) => shapesIn(one.on).includes(it)) &&
      !other.on.some((it) => one.on.includes(it)),
  );
  if (rest.length === 0) return one;
  // "To" can be the last day in one part and a choice in the other.
  const has = (field: FieldKept) =>
    one.fields.some((it) => it.kind === field.kind && isSameLabel(it.label, field.label));
  const more = rest.flatMap((other) => other.fields.filter((it) => !has(it)));
  return {
    ...one,
    on: [...one.on, ...rest.flatMap((other) => other.on)],
    fields: [...one.fields, ...more],
  };
}

function matchOf(one: FormKept, all: FormKept[]): FormKept | undefined {
  const isIn = (other: FormKept) => shapesIn(one.on).some((it) => shapesIn(other.on).includes(it));
  // Every object of a kind has the same form, and its title is what tells one from the other.
  const isNamesake = (other: FormKept) => plain(one.title) === plain(other.title);
  // The form that adds something and the one that changes it have the same fields. When one of them has lost a field,
  // the other one is more like it than what is left.
  const isSelf = (other: FormKept) =>
    plain(one.title) !== "" &&
    isNamesake(other) &&
    plain(one.button) === plain(other.button) &&
    isIn(other);
  const [best] = all
    .map((it) => wholeOf(it, all))
    .map((other) => ({ other, points: likeness(one, other) }))
    .sort(
      (a, b) =>
        Number(isSelf(b.other)) - Number(isSelf(a.other)) ||
        b.points - a.points ||
        Number(isNamesake(b.other)) - Number(isNamesake(a.other)),
    );
  return best && best.points >= 2 ? best.other : undefined;
}

/** The words of a label, in whatever order they stand: "Ada Lovelace, ada" and "ada · Ada Lovelace" name one person. */
const inOrder = (label: string) => plain(label).split(" ").sort().join(" ");
/** The field with this label. One whose label is the same to the letter comes first, and of these one of this kind. */
const fieldIn = (all: FieldKept[], label: string, kind?: FieldKept["kind"]) =>
  all.find((one) => plain(one.label) === plain(label) && one.kind === kind) ??
  all.find((one) => plain(one.label) === plain(label)) ??
  all.find((one) => isSameLabel(one.label, label)) ??
  all.find((one) => plain(label).includes(" ") && inOrder(one.label) === inOrder(label));

/**
 * The same field with a label that says more or less: "Filter by person" and "Person", or "File" and "Choose a file".
 * Only what is chosen has such labels, and only one field that is new there can be meant.
 */
function renamedIn(form: FormKept, now: FormKept, field: FieldKept): FieldKept | undefined {
  if (field.kind !== "choice" && field.kind !== "file") return undefined;
  const label = plain(field.label).replaceAll(" ", "");
  const [same, another] = now.fields.filter((one) => {
    const other = plain(one.label).replaceAll(" ", "");
    return (
      one.kind === field.kind &&
      !fieldIn(form.fields, one.label) &&
      Math.min(label.length, other.length) > 1 &&
      (label.includes(other) || other.includes(label))
    );
  });
  return another ? undefined : same;
}

/** Boxes can be fields of their own in one interface, and one field with several boxes in the other. */
function asBoxes({ fields }: FormKept, field: FieldKept): boolean {
  const labels = fields.map((one) => one.label);
  if (field.kind === "yes-no")
    return fields.some((one) => one.options?.some((it) => isSameLabel(it, field.label)));
  const { options = [] } = field;
  return (
    options.length > 0 && options.every((one) => labels.some((label) => isSameLabel(label, one)))
  );
}

const quoted = (words: string) => `"${short(words, 60)}"`;

/** What is missing in a form can stand behind an option that nobody could choose. */
const hiddenBy = ({ label, why }: NonNullable<FormKept["untried"]>[number]) =>
  `${label ? `"${label}" is a choice in it, and its options` : "It has a choice, and the options of that"} could not all be tried: ${why}`;

/** The choices of a form, those that it had before as well when there are any. */
function choicesOf(before: FormKept, { fields }: FormKept): string[] {
  const all = fields.filter((one) => one.kind === "choice").map((one) => one.label);
  const same = all.filter((one) => fieldIn(before.fields, one, "choice")?.kind === "choice");
  return same.length > 0 ? same : all;
}

/** What an address is without the names in it: "/api/trips/:one/film". The version of a server is no name. */
const kindOf = (target: string) =>
  target
    .split("/")
    .map((one) => (/\d/.test(one) && !/^v\d+$/.test(one) ? ":one" : one))
    .join("/");

const nameOf = ({ title, on }: FormKept) =>
  title ? `the form "${title}"` : `the fields on ${shapesIn(on)[0]}`;

/** Of something that has the name of a record, and could not be compared because the data has no such record now. */
const ofOtherData = (
  { name, list, now }: Gone,
  { where, ...more }: Pick<Item, "what" | "where"> & Pick<Cause, "form" | "on">,
): Omit<Item, "id" | "layer"> => {
  const { what, ...at } = more;
  return {
    state: "unseen",
    what,
    where,
    now: [],
    why: `"${name}" is a record of ${list} that the data does not have now`,
    cause: {
      kind: "data",
      of: list,
      name: quoted(name),
      ...at,
      others: [...new Set(now.map((one) => one.id))].slice(0, 3),
    },
  };
};

/**
 * `unpressed` are the shapes of pages on which something was not pressed now. What is missing there may stand behind
 * it, so it is not called lost. Neither is what has the name of a record that the data has no more, as far as
 * `behind` says so and the interface has the same for a record of now.
 */
export function compareWiring(
  before: Summary,
  after: Summary,
  result: Compared,
  unpressed: string[] = [],
  behind?: Behind,
) {
  const { there, items, differences } = result;
  const isCut = (on: Spot[]) =>
    on.length > 0 ? shapesIn(on).some((one) => unpressed.includes(one)) : unpressed.length > 0;
  const cut = "Not everything on its page was pressed now. --most opens more, see below";
  const add = (key: string, item: Omit<Item, "id" | "layer">) =>
    items.push({
      id: idOf("wiring", key),
      layer: "wiring",
      ...(item.state === "unseen" && causeOfUnseen(item)),
      ...item,
    });

  // Links: something has to lead there still, whatever it is.
  const known = [...new Set(Object.values(after.shapes))];
  /** Where somebody comes who sends a form, such as one with two days that a list is narrowed to. */
  const sentTo = after.submits.flatMap(({ effect }) =>
    effect?.to ? targetOf(effect.to, after.shapes, known) : [],
  );
  const leads = new Set([
    ...Object.keys(after.links),
    ...sentTo,
    ...Object.keys(before.links).filter((one) =>
      Object.keys(after.links).includes(targetOf(one, after.shapes, known)),
    ),
  ]);
  /**
   * A page can become a dialog or a part of another page. Its forms say where it is now. A page that is still there
   * and to which nothing leads is another matter.
   */
  const pages = new Set(after.pages.map((one) => after.shapes[one] ?? one));
  const placeNow = (target: string): FormKept[] => {
    if (pages.has(target)) return [];
    const own = before.forms.filter((one) => shapesIn(one.on).every((it) => it === target));
    const now = own.map((form) => {
      const same = matchOf(form, after.forms);
      const isSame =
        same &&
        (plain(form.title) === plain(same.title) || plain(form.button) === plain(same.button)) &&
        form.fields.every((one) => fieldIn(same.fields, one.label));
      return isSame ? same : undefined;
    });
    return now.every((one) => one !== undefined) ? now : [];
  };
  /**
   * Filters that somebody sets one after the other, and no link that sets them all. Each of them can be set still, so
   * they can be set together. Going through every order of them would take longer than anybody waits.
   */
  const isTogether = (target: string, on: Spot[]) => {
    const [path, query = ""] = target.split("?");
    const names = query.split("&");
    const has = (name: string) =>
      [...leads].some((one) => {
        const [at, own = ""] = one.split("?");
        return at === path && own.split("&").includes(name);
      });
    return on.length === 0 && names.length > 1 && names.every(has);
  };
  /** Every address of an interface that has something after its question mark, by what it is without the values. */
  const asked = (shapes: Record<string, string>) => {
    const all = new Map<string, string[]>();
    for (const address of Object.keys(shapes)) {
      if (!address.includes("?")) continue;
      const target = targetOf(address, shapes, []);
      const [, query = ""] = address.split("?");
      all.set(target, [...(all.get(target) ?? []), ...new URLSearchParams(query).values()]);
    }
    return all;
  };
  const [askedBefore, askedNow] = [asked(before.shapes), asked(after.shapes)];
  /** The same page with the same value under another name: "?view=late" and "?group=late" show the same. */
  const underOtherName = (target: string) => {
    const [path] = target.split("?");
    const values = askedBefore.get(target) ?? [];
    const many = target.split("&").length;
    return [...askedNow].find(
      ([one, own]) =>
        one !== target &&
        one.split("?")[0] === path &&
        one.split("&").length === many &&
        leads.has(one) &&
        values.some((it) => it.length > 2 && own.includes(it)),
    )?.[0];
  };
  /**
   * Of many rows only the first is pressed. Where a link of each row is something to press now, the address of the
   * first is found, and those of the others are not looked for.
   */
  const pressed = Object.entries(after.links).filter(([, { on }]) => on.length === 0);
  const isLikeThat = (target: string, on: Spot[]) =>
    /^https?:/.test(target) &&
    pressed.some(
      ([one]) =>
        /^https?:/.test(one) && before.links[one]?.on.some((it) => on.includes(it)) === true,
    );
  const spots = new Set(Object.values(before.links).flatMap((one) => one.on)).size;
  const kindsBefore = new Set(Object.keys(before.links).map(kindOf));
  /** Links with one cause: they stood around the pages, only what follows the question mark is gone, or they are of one kind. */
  const causeOfLink = (target: string, on: Spot[]): Cause | undefined => {
    const [path = "", query] = target.split("?");
    if (spots >= 6 && on.length * 2 > spots) return { kind: "around", of: "", name: target };
    if (query && on.length === 0 && (pages.has(path) || leads.has(path)))
      return { kind: "query", of: "", name: target, on: path };
    if (query || !target.startsWith("/")) return undefined;
    const beside = target.replace(/[^/]+$/, ":one");
    return {
      kind: "links",
      of: beside.length > "/:one".length && kindsBefore.has(beside) ? beside : kindOf(target),
      name: target,
    };
  };
  for (const [target, { name, on }] of Object.entries(before.links)) {
    if (leads.has(target) || isTogether(target, on) || isLikeThat(target, on)) {
      there.wiring++;
      continue;
    }
    const other = underOtherName(target);
    if (other) {
      there.wiring++;
      differences.push(`What ${target} showed is at ${other} now`);
      continue;
    }
    const now = placeNow(target);
    if (now.length > 0) {
      there.wiring++;
      for (const one of now)
        differences.push(
          `${target} is no page of its own any more, and ${nameOf(one)} opens on ${list(shapesIn(one.on))}`,
        );
      continue;
    }
    if (isCut(on)) {
      add(`link ${target}`, {
        state: "unseen",
        what: `Whether something leads to ${target}`,
        where: on,
        now: [],
        why: cut,
      });
      continue;
    }
    const gone = behind?.inAddress(target, Object.keys(after.links));
    if (gone) {
      const what = `Whether something leads to ${target}${name ? ` (it was "${name}")` : ""}`;
      add(`link ${target}`, ofOtherData(gone, { what, where: on }));
      continue;
    }
    const cause = causeOfLink(target, on);
    add(`link ${target}`, {
      signs: [`link ${target}`],
      state: "gone",
      what: `Nothing leads to ${target} any more${name ? ` (it was "${name}")` : ""}`,
      where: on,
      now: [],
      ...(cause && { cause }),
    });
  }

  // Forms: the form is found by its fields, because its title and its place can be others.
  const unseen = new Set<FormKept>();
  /**
   * The form of before is not there, and another one that was there before as well is the most like it. Whatever is
   * missing in that one says only that the form itself was not found.
   */
  const isTakenFor = (form: FormKept, same: FormKept) =>
    plain(form.title) !== plain(same.title) &&
    before.forms.some(
      (one) =>
        one !== form &&
        plain(one.title) === plain(same.title) &&
        shapesIn(one.on).some((it) => shapesIn(same.on).includes(it)),
    );
  const notFound = (form: FormKept, name: string, same: FormKept): Cause => ({
    kind: "form",
    of: `${form.title} ${shapesIn(form.on).join()}`,
    name,
    form: form.title,
    on: shapesIn(form.on)[0] ?? "",
    like: same.title,
  });
  const titles = after.forms.map((one) => one.title);
  /**
   * The record that a form is of, when the data has it no more. Another record of now has such a form, so the form is
   * there. What this one had besides is only known when it was the only one of its kind: then it is held to that of the
   * other record. When there was a second one before, that one is compared with itself.
   */
  const goneWith = (form: FormKept, same: FormKept | undefined): Gone | undefined => {
    const gone = behind?.inText(form.title, titles);
    if (!gone || gone.now.length === 0 || !same || isTakenFor(form, same)) return gone;
    const isKnown = (one: FormKept) => titles.some((it) => plain(it) === plain(one.title));
    return before.forms.some(
      (one) => one !== form && isKnown(one) && behind?.inText(form.title, [one.title]),
    )
      ? gone
      : undefined;
  };
  for (const form of before.forms) {
    const same = matchOf(form, after.forms);
    const key = `${form.title} ${shapesIn(form.on).join()}`;
    const isFound =
      same &&
      shapesIn(form.on).some((one) => shapesIn(same.on).includes(one)) &&
      (plain(form.title) === plain(same.title) || plain(form.button) === plain(same.button));
    if (!isFound && isCut(form.on)) {
      unseen.add(form);
      add(`form ${key}`, {
        state: "unseen",
        what: `Everything in ${nameOf(form)}`,
        where: form.on,
        now: [],
        why: cut,
      });
      continue;
    }
    const goneForm = goneWith(form, same);
    if (goneForm) {
      unseen.add(form);
      const what = `Everything in ${nameOf(form)}`;
      add(`form ${key}`, ofOtherData(goneForm, { what, where: form.on }));
      continue;
    }
    if (!same) {
      add(`form ${key}`, {
        state: "gone",
        what: `No form has the fields of ${nameOf(form)}: ${list(form.fields.map((one) => one.label))}`,
        where: form.on,
        now: [],
      });
      continue;
    }
    const moved = !shapesIn(form.on).some((one) => shapesIn(same.on).includes(one));
    if (moved && form.title)
      differences.push(
        plain(form.title) === plain(same.title)
          ? `${nameOf(form)} is on ${spotsText(same.on)} now`
          : `${nameOf(form)} was not seen on ${list(shapesIn(form.on))}, and one with its fields is on ${spotsText(same.on)}`,
      );
    if (form.over !== same.over && form.title)
      differences.push(
        `"${form.title}" ${same.over ? "lies over a page now" : "stands in a page now and lay over one"}`,
      );
    if (form.focus && same.focus && plain(form.focus) !== plain(same.focus))
      differences.push(
        `"${form.title}" opens with the focus in "${same.focus}" and not in "${form.focus}"`,
      );
    /** The form as it was sent now. One that says nothing when something is missing can still want it. */
    const sent = after.submits.filter(
      (one) => one.title === same.title && shapesIn(same.on).includes(one.shape),
    );
    const isSilent = sent.some((one) => one.silent);
    /** What came of the form while this field was empty. Nothing when nobody has tried that. */
    const whenEmpty = (label: string): Cause["empty"] => {
      const own = sent.filter(
        (one) => plain(one.button) === plain(same.button) && one.empty?.labels.includes(label),
      );
      return own.some((one) => one.empty?.isSent)
        ? "sent"
        : own.length > 0 || isSilent
          ? "held"
          : undefined;
    };
    /** Where the form is now. */
    const on =
      shapesIn(form.on).find((one) => shapesIn(same.on).includes(one)) ??
      shapesIn(same.on)[0] ??
      "";
    const inForm = (label: string) => ({ name: quoted(label), form: form.title, on });
    const isKnown = (field: FieldKept) => fieldIn(form.fields, field.label) !== undefined;
    const labels = same.fields.flatMap((one) => [one.label, ...(one.options ?? [])]);
    /** A record that the field offers, or one of several that it does, when the form offers records of now. */
    const goneIn = ({ label, options = [] }: FieldKept): Gone | undefined =>
      [label, ...options].flatMap((one) => behind?.inLabel(one, labels) ?? [])[0];
    for (const field of form.fields) {
      const now = fieldIn(same.fields, field.label, field.kind) ?? renamedIn(form, same, field);
      const fieldKey = `field ${key} ${field.label}`;
      const [untried] = same.untried ?? [];
      if (!now && (isCut(form.on) || (untried && !asBoxes(same, field)))) {
        add(fieldKey, {
          state: "unseen",
          what: `The field "${field.label}" of ${nameOf(form)}`,
          where: form.on,
          now: [],
          why: untried ? hiddenBy(untried) : cut,
        });
        continue;
      }
      if (!now && asBoxes(same, field)) {
        there.wiring++;
        continue;
      }
      if (now && !fieldIn(same.fields, field.label))
        differences.push(`"${field.label}" of ${nameOf(form)} is "${now.label}" now`);
      const gone = now ? undefined : goneIn(field);
      if (gone) {
        const what = `The field "${field.label}" of ${nameOf(form)}`;
        add(fieldKey, ofOtherData(gone, { what, where: form.on, form: form.title, on }));
        continue;
      }
      if (!now) {
        const others = same.fields.filter((one) => one.kind === field.kind && !isKnown(one));
        add(fieldKey, {
          state: "gone",
          what: `The field "${field.label}" is not in ${nameOf(form)} any more${others.length > 0 ? `. New there: ${list(others.map((one) => `"${one.label}"`))}` : ""}`,
          where: form.on,
          now: [],
          cause: isTakenFor(form, same)
            ? notFound(form, quoted(field.label), same)
            : {
                kind: "fields",
                of: key,
                ...inForm(field.label),
                choices: choicesOf(form, same),
              },
        });
        continue;
      }
      if (now.kind !== field.kind)
        add(`${fieldKey} kind`, {
          state: "gone",
          what: `The field "${field.label}" of ${nameOf(form)} took ${kinds[field.kind]} and takes ${kinds[now.kind]} now`,
          where: form.on,
          now: [],
          cause: {
            kind: "takes",
            of: `took ${kinds[field.kind]} and take ${kinds[now.kind]} now`,
            ...inForm(field.label),
          },
        });
      else if (field.required && !now.required) {
        const empty = whenEmpty(now.label);
        const had = `The field "${field.label}" of ${nameOf(form)} had to be filled in`;
        const isUnmarked = `${had} and is not marked as required any more`;
        add(`${fieldKey} required`, {
          state: "gone",
          // Only a form that went out with nothing in the field shows that it can be left empty.
          what:
            empty === "sent"
              ? `${had}, and the form is sent without it now`
              : isSilent
                ? `Nothing says any more that the field "${field.label}" of ${nameOf(form)} has to be filled in`
                : empty === "held"
                  ? `${isUnmarked}. The form did not go out while it was empty`
                  : `${isUnmarked}. Whether the form still refuses it was not seen`,
          where: form.on,
          now: [],
          cause: {
            kind: "required",
            of: empty === "sent" ? "sent" : "mark",
            ...inForm(field.label),
            ...(empty && { empty }),
          },
        });
      } else there.wiring++;
    }
  }

  // What a form does when it is sent.
  for (const submit of before.submits) {
    // Two forms of one page can have one title, and then their buttons tell them apart.
    const sameButton = (one: string) => plain(one) === plain(submit.button);
    const own = before.forms.filter(
      (one) => one.title === submit.title && shapesIn(one.on).includes(submit.shape),
    );
    const form = own.find((one) => sameButton(one.button)) ?? own[0];
    const same = form && matchOf(form, after.forms);
    // One without any field is known only by its place and by the name of its button.
    const all = after.submits.filter((one) =>
      form
        ? same && one.title === same.title && shapesIn(same.on).includes(one.shape)
        : one.shape === submit.shape && sameButton(one.button),
    );
    const found =
      all.find((one) => sameButton(one.button)) ??
      all.find((one) => plain(one.button) === plain(same?.button ?? ""));
    /** The title of a form can have the name of a record in it, and another record was opened now. */
    const ofOther = after.submits.find(
      (one) =>
        one.shape === submit.shape &&
        sameButton(one.button) &&
        sendsAll(one.effect?.sends ?? [], submit.effect?.sends ?? []),
    );
    const now = found && plain(found.title) === plain(submit.title) ? found : (ofOther ?? found);
    const key = `submit ${submit.shape} ${submit.title} ${submit.button}`;
    const name = `"${submit.button}" of "${submit.title}"`;
    const where = [`${submit.shape} ${submit.width}`];
    if (!submit.effect || doubtOf(submit)) {
      add(key, {
        state: "unseen",
        what: `What ${name} does`,
        where,
        now: [],
        why: `${doubtOf(submit)}. Try it by hand in both`,
      });
      continue;
    }
    // Then it was said above that the form is gone, or was not seen.
    if (form && (!same || unseen.has(form))) continue;
    if (!now && (!form || same?.button)) {
      add(key, {
        state: "unseen",
        what: `What ${name} does`,
        where,
        now: [],
        why: form
          ? "the form is there, and could not be sent now. Try it by hand"
          : "the form has no field by which it could be found again. Try it by hand",
      });
      continue;
    }
    if (now?.outOfReach) {
      add(key, {
        state: "gone",
        what: `${name} cannot be pressed any more: ${now.why}`,
        where,
        now: [],
      });
      continue;
    }
    if (!now?.effect) {
      add(key, {
        state: now ? "unseen" : "gone",
        what: now ? `What ${name} does` : `${name} has no button that sends it any more`,
        where,
        now: [],
        ...(now && { why: `the form could not be sent now: ${now.why}` }),
      });
      continue;
    }
    const { sends, keeps, typing } = now.effect;
    const withMore = (one: string) => requestIn(sends, one);
    for (const one of submit.effect.sends) {
      const more = !sends.includes(one) && withMore(one);
      if (more) differences.push(`${name} sends "${more}" and sent "${one}"`);
    }
    if (submit.silent === false && now.silent)
      add(`${key} silent`, {
        state: "gone",
        what: `${name} can be pressed while something is missing. Nothing happens then, and nothing says what is missing`,
        where,
        now: [],
      });
    const lost = [
      ...submit.effect.sends
        .filter((one) => !sends.includes(one) && !withMore(one))
        .map((one) => {
          const [request = ""] = one.split(" with ");
          const other = sends.find((it) => it.split(" with ")[0] === request);
          return other
            ? `sends "${other}" and sent "${one}"`
            : typing.sends.includes(one)
              ? `does not send ${one} any more, which goes out only while the form is filled in`
              : `does not send ${one} any more`;
        }),
      ...submit.effect.keeps
        .filter((one) => !keeps.includes(one))
        .map((one) => `does not keep "${one}" in the browser any more`),
      // What went out while somebody filled it in may go out later now, and not never.
      ...submit.effect.typing.sends
        .filter((one) => !typing.sends.includes(one) && !sends.includes(one))
        .map((one) => `does not send ${one} any more while the form is filled in`),
      ...submit.effect.typing.keeps
        .filter((one) => !typing.keeps.includes(one) && !keeps.includes(one))
        .map((one) => `does not keep "${one}" in the browser any more while the form is filled in`),
    ];
    if (lost.length === 0 && !isAnything(now)) lost.push("does nothing that can be seen any more");
    /** The records whose requests are sent for a record of now, with everything that they carried. */
    const goneRequests = submit.effect.sends.flatMap(
      (sent) => behind?.inRequest(sent, (one) => requestIn(sends, one) !== undefined) ?? [],
    );
    const [goneRequest] = goneRequests;
    if (goneRequest && goneRequests.length === lost.length) {
      add(key, ofOtherData(goneRequest, { what: `What ${name} does`, where }));
      continue;
    }
    const isNothing = sends.length === 0 && typing.sends.length === 0;
    const said =
      isNothing && now.effect.says.length > 0
        ? list(now.effect.says.map((one) => `"${short(one, 80)}"`))
        : undefined;
    const stopped = isNothing && now.stopped ? sentence(now.stopped) : undefined;
    if (lost.length > 0)
      add(key, {
        state: "gone",
        what: `${name} ${list(lost)}${said ? `. Nothing went out, and the page said ${said}` : ""}${stopped ? `. ${stopped}` : ""}`,
        where,
        now: [],
        cause:
          form && same && isTakenFor(form, same)
            ? notFound(form, `what ${quoted(submit.button)} sends`, same)
            : {
                kind: "sends",
                of: `${name} ${list(lost)}`,
                name: submit.shape,
                form: submit.title,
                on: submit.shape,
                ...(said && { said }),
                ...(stopped && { stopped }),
              },
      });
    else there.wiring++;
    // One that did not go out is told already.
    if (sends.length > 0 || keeps.length > 0 || now.effect.moves) {
      const wanted = neededIn(submit).filter((of) => !isMarked(form, of));
      for (const of of wanted) {
        const isNeeded = isNeededNow(of, wanted.length, now, same);
        const what = `${name} went out only with something ticked in "${of}"`;
        if (isNeeded) there.wiring++;
        else if (isNeeded === false)
          add(`${key} ticks ${of}`, {
            state: "gone",
            what: `${what}, and goes out with nothing ticked now`,
            where,
            now: [],
            cause: {
              kind: "ticks",
              of: "sent",
              name: quoted(of),
              form: submit.title,
              on: now.shape,
            },
          });
        else
          add(`${key} ticks ${of}`, {
            state: "unseen",
            what: `Whether ${name} still needs something ticked in "${of}"`,
            where,
            now: [],
            why: now.ticks
              ? "the form went out, and nobody could tell whether it does with nothing ticked. Try it by hand"
              : "the form has no list now in which something can be ticked. Try it by hand",
          });
      }
      // A record of an earlier version does not say what it needed.
      if (submit.ticks && wanted.length === 0)
        for (const of of neededIn(now).filter((one) => !isMarked(form, one)))
          differences.push(`${name} goes out only with something ticked in "${of}" now`);
    }
    if (submit.effect.goes !== now.effect.goes)
      differences.push(
        `After "${submit.title}" one is at ${now.effect.goes} and was at ${submit.effect.goes}`,
      );
  }
}

/** The lists without which a form does not go out as long as nothing is ticked in them. */
const neededIn = ({ ticks = [] }: Pick<Submit, "ticks">) =>
  ticks.flatMap((one) => (one.isNeeded ? one.of : []));

/** Whether a list is a field that has to be filled in. Then it is compared as one. */
const isMarked = (form: FormKept | undefined, of: string) =>
  form?.fields.some((one) => one.required && isSameLabel(one.label, of)) === true;

/** Whether a form still needs something ticked. A list can have another name now, or have become two. */
function isNeededNow(
  of: string,
  many: number,
  now: Omit<Submit, "chain">,
  form: FormKept | undefined,
): boolean | undefined {
  const { ticks = [] } = now;
  const own = ticks.filter((one) => isSameLabel(one.of, of));
  if (neededIn(now).length >= many || neededIn({ ticks: own }).length > 0 || isMarked(form, of))
    return true;
  const asked = own.length > 0 ? own : ticks;
  return asked.length > 0 && asked.every((one) => one.isNeeded === false) ? false : undefined;
}

const sentence = (words: string) => `${words.slice(0, 1).toUpperCase()}${words.slice(1)}`;

/** Things that could not be compared for one reason are looked at in one way. */
const causeOfUnseen = ({ why, what }: Pick<Item, "why" | "what">): { cause?: Cause } =>
  why ? { cause: { kind: "unseen", of: why, name: what } } : {};

/** Why the record does not say what a button does. Nothing when it does. */
export const doubtOf = (submit: Omit<Submit, "chain">): string | undefined =>
  submit.why
    ? `the form could not be sent when the record was made (${submit.why})`
    : submit.stopped
      ? `nothing went out when the record was made, and ${submit.stopped}`
      : !isAnything(submit)
        ? "nothing could be seen to happen when the record was made"
        : submit.unproven;

/** Whether something came of a form that was sent. */
export const isAnything = ({ effect }: Pick<Submit, "effect">) =>
  Boolean(
    effect &&
      (effect.sends.length > 0 ||
        effect.keeps.length > 0 ||
        effect.reads.length > 0 ||
        effect.says.length > 0 ||
        effect.moves),
  );

const kinds: Record<FieldKept["kind"], string> = {
  text: "any text",
  email: "an e-mail address",
  tel: "a telephone number",
  url: "an address on the web",
  password: "a password",
  number: "a number",
  day: "a day",
  choice: "one of several",
  choices: "some of several",
  "yes-no": "yes or no",
  file: "a file",
};

/** A flow as it was tried now, with the address at which it begins, its end and the steps at this width. */
type Tried = Recorded["flows"][number] & { start?: string; end?: Flow["end"] };

/** Everything that can be read or pressed in an interface. */
const wordsIn = ({ words, links, forms, counts }: Summary): string[] => [
  ...Object.values(words).flat(),
  ...Object.values(links).map((one) => one.name),
  ...forms.flatMap(({ title, button, fields }) => [
    title,
    button,
    ...fields.flatMap((one) => [one.label, ...(one.options ?? [])]),
  ]),
  ...counts.map((one) => one.label),
];

/**
 * The record because of which a flow stopped, when the data has it no more. The interface must have for a record of now
 * what the flow did not find. Whatever else stops a flow is not put down to the data. `isLocked` says that its start or
 * its end names the record. These stay as they were, and only the steps can be written anew.
 */
function goneInFlow(
  { why = "", start = "", way = [], end = {} }: Tried,
  behind: Behind,
  after: Summary,
): { gone: Gone; isLocked: boolean } | undefined {
  const addresses = Object.keys(after.links);
  const inWords = (text: string) => {
    const all = wordsIn(after);
    return behind.inLabel(text, all) ?? behind.inText(text, all);
  };
  const locked = (gone: Gone | undefined) => gone && { gone, isLocked: true };
  const atStart = behind.inAddress(start, addresses);
  if (atStart) return locked(atStart);
  const [, number, what = ""] =
    /^step (\d+): (nothing that can be pressed is named|no field is named|.* is none of its choices)/.exec(
      why,
    ) ?? [];
  if (number) {
    const step = way[Number(number) - 1] ?? "";
    const gone = inWords(
      typeof step === "object" && "fill" in step && what.endsWith("choices")
        ? step.with
        : (saidIn(step)[0] ?? ""),
    );
    const atEnd = [behind.inAddress(end.at ?? "", addresses), ...(end.reads ?? []).map(inWords)];
    return gone && { gone, isLocked: atEnd.some((one) => one !== undefined) };
  }
  const [, place] = /^it ends at (\S+) and not at /.exec(why) ?? [];
  if (place) return locked(behind.inAddress(end.at ?? "", [place]));
  const words = (end.reads ?? []).find((one) => why.startsWith(`"${one}" cannot be read`));
  // What somebody has typed on the way does not come from the data.
  if (words)
    return way.some((one) => typeof one === "object" && "fill" in one && words.includes(one.with))
      ? undefined
      : locked(inWords(words));
  const [, wanted, others = ""] = /^(\w+ \S+) was not sent(.*)$/s.exec(why) ?? [];
  const sent: string[] = others.match(/[A-Z]+ \/[^\s,]*/g) ?? [];
  return wanted ? locked(behind.inRequest(wanted, (one) => sent.includes(one))) : undefined;
}

/** A button that no pointer gets to is one thing for all flows of a page, and the same end at both widths is one too. */
function causeOfFlow({ goal, width, why = "", start }: Tried): Cause | undefined {
  if (/^step \d+: .* no pointer gets to it/.test(why) && start)
    return {
      kind: "covered",
      of: `${start} ${width}`,
      name: String(width),
      form: goal,
      on: start,
    };
  return why
    ? { kind: "stops", of: `${goal} ${why}`, name: String(width), form: goal, on: start ?? "" }
    : undefined;
}

/** `behind` and the interface of now say whether a flow stopped only because a record is not there any more. */
export function compareFlows(
  before: Recorded,
  after: Tried[],
  result: Compared,
  { behind, summary }: { behind?: Behind | undefined; summary?: Summary } = {},
) {
  for (const flow of before.flows) {
    const now = after.find((one) => one.goal === flow.goal && one.width === flow.width);
    if (now && !now.why) {
      result.there.flows++;
      if (now.steps > flow.steps)
        result.differences.push(
          `"${flow.goal}" takes ${now.steps} steps at ${flow.width} and took ${flow.steps}`,
        );
      continue;
    }
    const id = idOf("flows", `${flow.goal} ${flow.width}`);
    if (now?.doubt) {
      result.items.push({
        id,
        layer: "flows",
        state: "unseen",
        what: `Whether "${flow.goal}" can be done at ${flow.width}`,
        where: [],
        now: [],
        why: `${now.doubt}. With the one that was taken: ${now.why}. A step can say which one it means, such as "number": 2`,
      });
      continue;
    }
    const other = now && behind && summary && goneInFlow(now, behind, summary);
    if (other) {
      const { gone, isLocked } = other;
      const { cause, ...item } = ofOtherData(gone, {
        what: `Whether "${flow.goal}" can be done at ${flow.width}`,
        where: [],
        form: flow.goal,
      });
      result.items.push({
        id,
        layer: "flows",
        ...item,
        // Its steps can name another record. Its start and its end are those of the record.
        why: `${item.why}. ${isLocked ? "The start or the end of the flow names it, so it needs the data of the record" : "The steps can name a record that is there"}`,
        ...(cause && { cause: { ...cause, kind: isLocked ? "locked" : "renamed", of: "" } }),
      });
      continue;
    }
    const cause = now && causeOfFlow(now);
    result.items.push({
      id,
      layer: "flows",
      state: "gone",
      what: `"${flow.goal}" cannot be done at ${flow.width}: ${now?.why ?? "it was not tried"}`,
      where: [],
      now: [],
      ...(cause && { cause }),
    });
  }
}

/** How a kind of record is called with one of its fields: "loans: from" is `loans` and `from`. */
const partsOf = (name: string) => {
  const at = name.indexOf(": ");
  return [name.slice(0, at), name.slice(at + 2)] as const;
};

/** A field of the data that a page showed, and does not show now as far as anybody can tell. */
interface Missing {
  group: string;
  field: string;
  spots: Spot[];
  now: string[];
  state: State;
  onlySign?: boolean;
  wasSign?: boolean;
  /** Nobody has read the value itself there, only something that the page said because of it. */
  isFollowed?: boolean;
  why?: string;
  /** It stood around most pages. */
  isAround?: boolean;
}

/** Which data stands on which page. Every page that has shown a field is asked for it. */
function missingFacts(before: Summary, after: Summary, there: Compared["there"]): Missing[] {
  const missing: Missing[] = [];
  const measured = new Set(after.facts.measured);
  const opened = shapesIn(before.facts.measured);
  const byName = new Map(after.facts.facts.map((one) => [one.name, one]));
  /** The fields that a page was given now, and of which records. */
  const givenAt = new Map(
    Object.entries(after.facts.given ?? {}).map(([spot, all]) => {
      const names = new Set(all.map((at) => after.facts.facts[at]?.name ?? ""));
      return [spot, { names, groups: new Set([...names].map((one) => partsOf(one)[0])) }];
    }),
  );
  for (const fact of before.facts.facts) {
    const [group, field] = partsOf(fact.name);
    const same = byName.get(fact.name);
    for (const [level, spots] of [
      ["words", fact.words],
      ["looks", fact.looks],
    ] as const) {
      /** Where the value itself could be read, something that follows from it does not stand in for it. */
      const isOwn = (spot: Spot) => level === "words" && fact.own.includes(spot);
      const gone = spots.filter((spot) => {
        if (isOwn(spot)) return !same?.own.includes(spot) && !same?.comes?.includes(spot);
        return !same?.words.includes(spot) && !(level === "looks" && same?.looks.includes(spot));
      });
      there.facts += spots.length - gone.length;
      const now = (gone.some(isOwn) ? same?.own : same?.words) ?? [];
      /** Other pages that show it at the same width. Whoever has a phone cannot read what stands on a desk only. */
      const othersOf = (spot: Spot) =>
        shapesIn(now.filter((one) => widthIn(one) === widthIn(spot))).filter(
          (one) => !gone.includes(`${one} ${widthIn(spot)}`),
        );
      const byWhy = new Map<
        string,
        { why: string; isFollowed: boolean; own: Spot[]; others: string[] }
      >();
      for (const spot of gone) {
        const given = givenAt.get(spot);
        const isFollowed = level === "words" && !isOwn(spot);
        const why = !measured.has(spot)
          ? "this page could not be opened now"
          : same?.unsure.includes(spot)
            ? "the page is another one each time, or breaks when this is changed"
            : given?.groups.has(group) && !given.names.has(fact.name)
              ? "no record on this page has it now. Compare with the same data"
              : isOwn(spot) && fact.kind === "other" && same?.words.includes(spot)
                ? "it stood there as it is in the data. Now something else there follows from it, which can be the same in other words"
                : isFollowed && fact.kind === "number"
                  ? "no number stood there. Something came with another amount, and that depends on how much there is in the data"
                  : "";
        const others = why ? [] : othersOf(spot);
        const key = JSON.stringify([isFollowed, why, others]);
        const known = byWhy.get(key) ?? { why, isFollowed, own: [], others };
        known.own.push(spot);
        byWhy.set(key, known);
      }
      const was = shapesIn([...fact.words, ...fact.looks]);
      const isMenu = isAround(fact, before.facts.measured);
      for (const { why, isFollowed, own, others } of byWhy.values()) {
        // On a page that is new the menu has not moved.
        const fresh = isMenu
          ? []
          : others.filter((one) => opened.includes(one) && !was.includes(one));
        missing.push({
          group,
          field,
          spots: own,
          isAround: isMenu,
          ...(why
            ? { state: "unseen", now: [], why }
            : {
                state: fresh.length > 0 ? "moved" : others.length > 0 ? "elsewhere" : "gone",
                now: fresh.length > 0 ? fresh : others,
                onlySign: level === "words" && own.every((one) => same?.looks.includes(one)),
                wasSign: level === "looks",
                isFollowed,
              }),
        });
      }
    }
    // What nobody could tell when the record was made is not there, and it is not lost.
    if (fact.unsure.length > 0)
      missing.push({
        group,
        field,
        spots: fact.unsure,
        now: [],
        state: "unseen",
        why: "nobody could tell when the record was made, because the page is another one each time, or breaks when this is changed",
      });
  }
  return missing;
}

/** The same for pages whose data is not known, by the words of their columns and terms. */
function missingWords(before: Summary, after: Summary, there: Compared["there"]): Missing[] {
  const missing = new Map<string, Missing>();
  const opened = shapesIn(Object.keys(before.words));
  for (const { label, on, state, now, why } of saidStill(before, after)) {
    if (state === "there") {
      there.facts++;
      continue;
    }
    const was = shapesIn(before.values.filter((it) => it.label === label).map((it) => it.on));
    const others = shapesIn(now).filter((it) => it !== shapeIn(on));
    const fresh = others.filter((it) => opened.includes(it) && !was.includes(it));
    const reason = after.words[on] ? why : "this page could not be opened now";
    const one: Omit<Missing, "spots"> = {
      group: "text",
      field: label,
      ...(reason
        ? { state: "unseen", now: [], why: reason }
        : {
            state: fresh.length > 0 ? "moved" : others.length > 0 ? "elsewhere" : "gone",
            now: fresh.length > 0 ? fresh : others,
          }),
    };
    const key = JSON.stringify(one);
    const known = missing.get(key) ?? { ...one, spots: [] };
    if (!known.spots.includes(on)) known.spots.push(on);
    missing.set(key, known);
  }
  return [...missing.values()];
}

export function compareFacts(before: Summary, after: Summary, result: Compared, behind?: Behind) {
  const { there, items } = result;
  /** What is gone from one page is brought back there, and what stood around all of them in one place as well. */
  const causeOf = (item: Omit<Item, "id" | "layer">, isAround: boolean): { cause?: Cause } => {
    if (item.state === "unseen") return causeOfUnseen(item);
    if (isAround) return { cause: { kind: "around", of: "", name: item.what } };
    const [shape = "", another] = shapesIn(item.where);
    return shape && !another
      ? { cause: { kind: "page", of: shape, name: item.what, on: shape } }
      : {};
  };
  const add = (key: string, item: Omit<Item, "id" | "layer">, isAround = false) =>
    items.push({ id: idOf("facts", key), layer: "facts", ...item, ...causeOf(item, isAround) });
  const measured = new Set(after.facts.measured);

  // An earlier version took everything on a page that changes by itself for data.
  const isOld = before.facts.facts.length > 0 && !before.facts.given;
  if (isOld)
    add("facts of an earlier version", {
      state: "unseen",
      what: "Which data each page shows",
      where: [],
      now: [],
      why: "The record was made by an earlier version of the command, which could not tell the data from what a page changes by itself. Make it once more where the old interface is: record --again",
    });
  /** What stood on a page and stands in a menu of it now. It is there, and somebody has to open something to read it. */
  const inMenus = new Map<string, string[]>();
  for (const { name, pressed = [] } of isOld ? [] : after.facts.facts) {
    const was = before.facts.facts.find((one) => one.name === name);
    for (const shape of shapesIn(pressed.filter((one) => !was?.pressed?.includes(one))))
      inMenus.set(shape, [...(inMenus.get(shape) ?? []), name]);
  }
  for (const [shape, names] of inMenus)
    result.differences.push(
      `${list(names)} ${names.length > 1 ? "are" : "is"} in a menu or a list on ${shape} now, and ${names.length > 1 ? "were" : "was"} on the page`,
    );
  const missing = isOld
    ? []
    : [...missingFacts(before, after, there), ...missingWords(before, after, there)];
  // Facts of the same records that are gone from the same page belong into one answer.
  const groups = new Map<string, Missing[]>();
  for (const one of missing) {
    // What nobody can tell of a page is one matter, whatever records it speaks of.
    const isUnseen = one.state === "unseen";
    // The menu is one matter as well, on whichever pages it says less.
    const key = JSON.stringify([
      isUnseen && one.group !== "text" ? "" : one.group,
      one.isAround && !isUnseen ? "around" : one.spots,
      one.state,
      one.onlySign,
      one.wasSign,
      one.isFollowed,
      one.why,
      one.state === "elsewhere" ? "" : one.now,
    ]);
    groups.set(key, [...(groups.get(key) ?? []), one]);
  }
  for (const all of groups.values()) {
    const [first] = all as [Missing, ...Missing[]];
    const fields = all.map((one) => one.field);
    const name = [...new Set(all.map((one) => one.group))]
      .map((group) => {
        const own = list(all.filter((one) => one.group === group).map((one) => one.field));
        return group === "text" ? own : `${group}: ${own}`;
      })
      .join("; ");
    const isMenu = first.isAround && first.state !== "unseen";
    const where = [...new Set(all.flatMap((one) => one.spots))].sort();
    const said = isMenu
      ? `What stands around the pages${first.isFollowed ? ` because of ${name} is not there` : `, ${name}, cannot be read`} ${first.state === "gone" ? "anywhere" : "on some of them"}`
      : first.onlySign
        ? `${name} ${all.length > 1 ? "are" : "is"} only a sign, a colour or a text for those who listen now, without a word that can be seen`
        : first.wasSign
          ? `${name} ${all.length > 1 ? "were" : "was"} a sign, a colour or a part of a chart, and nothing shows ${all.length > 1 ? "them" : "it"} there now`
          : first.isFollowed
            ? `What the page says because of ${name} is not there any more`
            : `${name} cannot be read there`;
    const inAll = all.map((one) => one.now);
    const isOfRecord = first.why?.startsWith("nobody could tell when");
    add(
      `fact ${first.group} ${fields.join()} ${where.join()} ${first.wasSign ?? false}${first.isFollowed ? " followed" : ""}${isOfRecord ? " in the record" : ""}`,
      {
        ...(first.state !== "unseen" && {
          signs: all.flatMap((one) =>
            one.spots.map(
              (spot) => `${first.wasSign ? "sign" : "fact"} ${one.group}: ${one.field} @ ${spot}`,
            ),
          ),
        }),
        state: first.state,
        what: first.state === "unseen" ? name : said,
        where,
        now: (inAll[0] ?? []).filter((one) => inAll.every((it) => it.includes(one))),
        ...(first.why && { why: first.why }),
      },
      isMenu,
    );
  }

  // What people can do on a page.
  for (const [id, spots] of Object.entries(before.can)) {
    const own = after.can[id] ?? [];
    const gone = spots.filter((one) => !own.includes(one));
    there.facts += spots.length - gone.length;
    if (gone.length === 0) continue;
    const isMeasured = gone.some((one) => measured.has(one));
    // At another width it is still there. That can be meant so, and still somebody has to say it.
    const others = shapesIn(own).filter((one) => !shapesIn(gone).includes(one));
    add(
      `can ${id}`,
      {
        signs: gone.map((spot) => `can ${id} @ ${spot}`),
        state: isMeasured ? (others.length > 0 ? "elsewhere" : "gone") : "unseen",
        what: whatOf(id).replace(/\.$/, ""),
        where: gone,
        now: others,
        needs: id,
        ...(!isMeasured && { why: "this page could not be opened now" }),
      },
      id.startsWith("frame."),
    );
  }

  // Counts, and whether they are said when they are nought.
  const lostCounts = new Map<string, string[]>();
  for (const { label, on } of before.counts) {
    const same = after.counts.filter((one) => plain(one.label) === plain(label));
    const own = same.flatMap((one) => one.on);
    const gone = on.filter((spot) => measured.has(spot) && !own.includes(spot));
    there.facts += on.length - gone.length;
    const beside = after.counts.filter((one) => one.on.some((spot) => gone.includes(spot)));
    const other = behind?.inLabel(
      label,
      beside.map((one) => one.label),
    );
    if (gone.length > 0 && other)
      items.push({
        id: idOf("facts", `count ${label} ${gone.join()}`),
        layer: "facts",
        ...ofOtherData(other, { what: `How many there are of "${label}"`, where: gone }),
      });
    else if (gone.length > 0)
      lostCounts.set(gone.join(), [...(lostCounts.get(gone.join()) ?? []), label]);
  }
  for (const [spots, labels] of lostCounts) {
    const where = spots.split(",");
    const others = shapesIn(
      after.counts
        .filter((one) => labels.some((it) => plain(it) === plain(one.label)))
        .flatMap((one) => one.on),
    ).filter((one) => !shapesIn(where).includes(one));
    add(`count ${labels.join()} ${spots}`, {
      signs: labels.flatMap((label) => where.map((spot) => `count ${plain(label)} @ ${spot}`)),
      state: others.length > 0 ? "elsewhere" : "gone",
      what: `How many there are of ${list(labels.map((one) => `"${one}"`))}`,
      where,
      now: others,
      ...(where.length > 4 && { needs: "frame.waiting" }),
    });
  }
  const noughts = new Map<string, { labels: string[]; where: Spot[] }>();
  for (const { shape, width, labels } of before.noughts) {
    const same = after.noughts.find((one) => one.shape === shape && one.width === width);
    const gone = labels.filter((one) => !same?.labels.some((it) => plain(it) === plain(one)));
    there.facts += labels.length - gone.length;
    if (gone.length === 0) continue;
    const known = noughts.get(shape) ?? { labels: [], where: [] };
    known.labels = [...new Set([...known.labels, ...gone])];
    known.where.push(`${shape} ${width}`);
    noughts.set(shape, known);
  }
  for (const [shape, { labels, where }] of noughts)
    add(`nought ${shape}`, {
      signs: labels.flatMap((label) => where.map((spot) => `nought ${plain(label)} @ ${spot}`)),
      state: "gone",
      what: `That there are none of ${list(labels.map((one) => `"${one}"`))}. A state without records is not said`,
      where,
      now: [],
      needs: "list.states",
    });

  // Columns by which a list could be put in order.
  const columns = new Map<string, { labels: string[]; where: Spot[] }>();
  for (const { shape, width, label } of before.orders) {
    const own = after.orders.filter((one) => one.shape === shape && one.width === width);
    if (own.some((one) => plain(one.label) === plain(label))) {
      there.facts++;
      continue;
    }
    // The whole list cannot be sorted there any more, and that is said above.
    if (own.length === 0 && before.can["list.sort"]?.includes(`${shape} ${width}`)) continue;
    const known = columns.get(shape) ?? { labels: [], where: [] };
    if (!known.labels.includes(label)) known.labels.push(label);
    if (!known.where.includes(`${shape} ${width}`)) known.where.push(`${shape} ${width}`);
    columns.set(shape, known);
  }
  for (const [shape, { labels, where }] of columns)
    add(`order ${shape} ${labels.join()}`, {
      signs: labels.flatMap((label) => where.map((spot) => `order ${plain(label)} @ ${spot}`)),
      state: "gone",
      what: `The list in the order of ${list(labels.map((one) => `"${one}"`))}`,
      where,
      now: [],
      needs: "list.sort",
    });
}

export function compareAll(
  before: Recorded,
  after: Summary,
  flows: Tried[],
  unpressed: string[] = [],
  behind?: Behind,
): Compared {
  const result: Compared = {
    there: { wiring: 0, flows: 0, facts: 0 },
    items: [],
    differences: [],
  };
  compareWiring(before, after, result, unpressed, behind);
  compareFlows(before, flows, result, { behind, summary: after });
  compareFacts(before, after, result, behind);
  result.differences = [...new Set(result.differences)];
  return result;
}

/** Whether something that was left out once is there, by one of its signs, such as "count late @ /loans 390". */
export function isThere(sign: string, now: Summary): boolean {
  const [, kind, name = "", spot = ""] = /^(\w+) (.*?)(?: @ (.*))?$/.exec(sign) ?? [];
  const fact = now.facts.facts.find((one) => one.name === name);
  switch (kind) {
    case "link":
      return name in now.links;
    case "can":
      return now.can[name]?.includes(spot) ?? false;
    case "count":
      return now.counts.some((one) => plain(one.label) === name && one.on.includes(spot));
    case "nought":
      return now.noughts.some(
        (one) =>
          `${one.shape} ${one.width}` === spot && one.labels.some((it) => plain(it) === name),
      );
    case "order":
      return now.orders.some(
        (one) => `${one.shape} ${one.width}` === spot && plain(one.label) === name,
      );
    case "fact":
      return fact?.words.includes(spot) ?? false;
    case "sign":
      return (fact?.words.includes(spot) || fact?.looks.includes(spot)) ?? false;
    default:
      return false;
  }
}
