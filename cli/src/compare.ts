import { sha256 } from "./archive.ts";
import type { Submit } from "./gather.ts";
import { list } from "./say.ts";
import {
  type FieldKept,
  type FormKept,
  factsByWords,
  plain,
  type Recorded,
  type Spot,
  type Summary,
  shapeIn,
  targetOf,
  widthIn,
} from "./summary.ts";
import { whatOf } from "./uses.ts";

export type Layer = "wiring" | "flows" | "facts";
/**
 * `gone`: it is nowhere. `elsewhere`: other pages show it, and did so before. `moved`: a page shows it that did not
 * before. `unseen`: it could not be compared, which is not the same as being there.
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
}

export interface Compared {
  /** How many things of each layer are as they were. */
  there: Record<Layer, number>;
  items: Item[];
  /** What is different and takes nothing away. */
  differences: string[];
}

const idOf = (layer: Layer, key: string) =>
  `${layer[0]}${BigInt(`0x${sha256(Buffer.from(key)).slice(0, 12)}`)
    .toString(36)
    .slice(0, 4)}`;

const shapesIn = (spots: Spot[]) => [...new Set(spots.map(shapeIn))];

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
  const same = one.fields.filter((it) => fieldIn(other.fields, it.label)).length;
  const sameButton = one.button && plain(one.button) === plain(other.button);
  const samePlace = shapesIn(one.on).some((it) => shapesIn(other.on).includes(it));
  return same * 2 + (sameButton ? 1.5 : 0) + (samePlace ? 1 : 0);
}

function matchOf(one: FormKept, all: FormKept[]): FormKept | undefined {
  // Every object of a kind has the same form, and its title is what tells one from the other.
  const isNamesake = (other: FormKept) => Number(plain(one.title) === plain(other.title));
  const [best] = all
    .map((other) => ({ other, points: likeness(one, other) }))
    .sort((a, b) => b.points - a.points || isNamesake(b.other) - isNamesake(a.other));
  return best && best.points >= 2 ? best.other : undefined;
}

/** A label can have its explanation behind it: "Remind" and "Remind. By e-mail, a week before" are one field. */
function isSameLabel(one: string, other: string): boolean {
  const [a, b] = [plain(one) || one, plain(other) || other];
  return a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `);
}
/** The field with this label. One whose label is the same to the letter comes first. */
const fieldIn = (all: FieldKept[], label: string) =>
  all.find((one) => plain(one.label) === plain(label)) ??
  all.find((one) => isSameLabel(one.label, label));

const nameOf = ({ title, on }: FormKept) =>
  title ? `the form "${title}"` : `the fields on ${shapesIn(on)[0]}`;

/**
 * `unpressed` are the shapes of pages on which something was not pressed now. What is missing there may stand behind
 * it, so it is not called lost.
 */
export function compareWiring(
  before: Summary,
  after: Summary,
  result: Compared,
  unpressed: string[] = [],
) {
  const { there, items, differences } = result;
  const isCut = (on: Spot[]) =>
    on.length > 0 ? shapesIn(on).some((one) => unpressed.includes(one)) : unpressed.length > 0;
  const cut = "Not everything on its page was pressed now. --most opens more, see below";
  const add = (key: string, item: Omit<Item, "id" | "layer">) =>
    items.push({ id: idOf("wiring", key), layer: "wiring", ...item });

  // Links: something has to lead there still, whatever it is.
  const known = [...new Set(Object.values(after.shapes))];
  const leads = new Set([
    ...Object.keys(after.links),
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
  for (const [target, { name, on }] of Object.entries(before.links)) {
    if (leads.has(target) || isTogether(target, on)) {
      there.wiring++;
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
    add(`link ${target}`, {
      signs: [`link ${target}`],
      state: "gone",
      what: `Nothing leads to ${target} any more${name ? ` (it was "${name}")` : ""}`,
      where: on,
      now: [],
    });
  }

  // Forms: the form is found by its fields, because its title and its place can be others.
  const unseen = new Set<FormKept>();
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
    const isKnown = (field: FieldKept) => fieldIn(form.fields, field.label) !== undefined;
    for (const field of form.fields) {
      const now = fieldIn(same.fields, field.label);
      const fieldKey = `field ${key} ${field.label}`;
      if (!now && isCut(form.on)) {
        add(fieldKey, {
          state: "unseen",
          what: `The field "${field.label}" of ${nameOf(form)}`,
          where: form.on,
          now: [],
          why: cut,
        });
        continue;
      }
      if (!now) {
        const others = same.fields.filter((one) => one.kind === field.kind && !isKnown(one));
        add(fieldKey, {
          state: "gone",
          what: `The field "${field.label}" is not in ${nameOf(form)} any more${others.length > 0 ? `. New there: ${list(others.map((one) => `"${one.label}"`))}` : ""}`,
          where: form.on,
          now: [],
        });
        continue;
      }
      if (now.kind !== field.kind)
        add(`${fieldKey} kind`, {
          state: "gone",
          what: `The field "${field.label}" of ${nameOf(form)} took ${kinds[field.kind]} and takes ${kinds[now.kind]} now`,
          where: form.on,
          now: [],
        });
      else if (field.required && !now.required)
        add(`${fieldKey} required`, {
          state: "gone",
          what: `The field "${field.label}" of ${nameOf(form)} had to be filled in and can be left empty now`,
          where: form.on,
          now: [],
        });
      else there.wiring++;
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
    const now =
      all.find((one) => sameButton(one.button)) ??
      all.find((one) => plain(one.button) === plain(same?.button ?? ""));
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
    const lost = [
      ...submit.effect.sends
        .filter((one) => !sends.includes(one))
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
    if (lost.length > 0) add(key, { state: "gone", what: `${name} ${list(lost)}`, where, now: [] });
    else there.wiring++;
    if (submit.effect.goes !== now.effect.goes)
      differences.push(
        `After "${submit.title}" one is at ${now.effect.goes} and was at ${submit.effect.goes}`,
      );
  }
}

/** Why the record does not say what a button does. Nothing when it does. */
export const doubtOf = (submit: Omit<Submit, "chain">): string | undefined =>
  submit.why
    ? `the form could not be sent when the record was made (${submit.why})`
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

export function compareFlows(before: Recorded, after: Recorded["flows"], result: Compared) {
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
    result.items.push({
      id: idOf("flows", `${flow.goal} ${flow.width}`),
      layer: "flows",
      state: "gone",
      what: `"${flow.goal}" cannot be done at ${flow.width}: ${now?.why ?? "it was not tried"}`,
      where: [],
      now: [],
    });
  }
}

/** How a kind of record is called with one of its fields: "loans: from" is `loans` and `from`. */
const partsOf = (name: string) => {
  const at = name.indexOf(": ");
  return [name.slice(0, at), name.slice(at + 2)] as const;
};

export function compareFacts(before: Summary, after: Summary, result: Compared) {
  const { there, items } = result;
  const add = (key: string, item: Omit<Item, "id" | "layer">) =>
    items.push({ id: idOf("facts", key), layer: "facts", ...item });
  const measured = new Set([
    ...after.facts.measured,
    ...(after.facts.facts.length === 0 ? Object.keys(after.words) : []),
  ]);

  const byWords = before.facts.facts.length === 0;
  const old = byWords ? factsByWords(before.values, before.words) : before.facts;
  const now = byWords ? factsByWords(before.values, after.words) : after.facts;
  interface Missing {
    group: string;
    field: string;
    spots: Spot[];
    now: string[];
    state: State;
    onlySign: boolean;
    wasSign: boolean;
  }
  const missing: Missing[] = [];
  for (const fact of old.facts) {
    const [group, field] = partsOf(fact.name);
    const same = now.facts.find((one) => one.name === fact.name);
    if (fact.words.length + fact.looks.length === 0) continue;
    if (!same) {
      missing.push({
        group,
        field,
        spots: [...fact.words, ...fact.looks],
        now: [],
        state: "unseen",
        onlySign: false,
        wasSign: false,
      });
      continue;
    }
    for (const [level, spots] of [
      ["words", fact.words],
      ["looks", fact.looks],
    ] as const) {
      const isThere = (spot: Spot) =>
        same.words.includes(spot) || (level === "looks" && same.looks.includes(spot));
      const gone = spots.filter((spot) => !isThere(spot));
      there.facts += spots.length - gone.length;
      // A page that nobody could measure has not lost anything yet.
      for (const isMeasured of [true, false]) {
        const own = gone.filter((spot) => measured.has(spot) === isMeasured);
        if (own.length === 0) continue;
        const others = shapesIn(same.words).filter((one) => !shapesIn(own).includes(one));
        const was = shapesIn([...fact.words, ...fact.looks]);
        const fresh = others.filter((one) => !was.includes(one));
        missing.push({
          group,
          field,
          spots: own,
          now: fresh.length > 0 ? fresh : others,
          state: !isMeasured
            ? "unseen"
            : fresh.length > 0
              ? "moved"
              : others.length > 0
                ? "elsewhere"
                : "gone",
          onlySign: level === "words" && own.every((spot) => same.looks.includes(spot)),
          wasSign: level === "looks",
        });
      }
    }
  }
  // Facts of the same records that are gone from the same page belong into one answer.
  const groups = new Map<string, Missing[]>();
  for (const one of missing) {
    const key = [
      one.group,
      one.spots.join(),
      one.state,
      one.onlySign,
      one.wasSign,
      one.state === "elsewhere" ? "" : one.now.join(),
    ].join(" ");
    groups.set(key, [...(groups.get(key) ?? []), one]);
  }
  for (const all of groups.values()) {
    const [first] = all as [Missing, ...Missing[]];
    const fields = all.map((one) => one.field);
    const name = first.group === "text" ? list(fields) : `${first.group}: ${list(fields)}`;
    const said = first.onlySign
      ? `${name} ${all.length > 1 ? "are" : "is"} only a sign or a colour now, without a word`
      : first.wasSign
        ? `${name} ${all.length > 1 ? "were" : "was"} a sign, a colour or a part of a chart, and nothing shows ${all.length > 1 ? "them" : "it"} there now`
        : `${name} cannot be read there`;
    const inAll = all.map((one) => one.now);
    add(`fact ${first.group} ${fields.join()} ${first.spots.join()} ${first.wasSign}`, {
      signs: all.flatMap((one) =>
        first.spots.map(
          (spot) => `${first.wasSign ? "sign" : "fact"} ${one.group}: ${one.field} @ ${spot}`,
        ),
      ),
      state: first.state,
      what: first.state === "unseen" ? name : said,
      where: first.spots,
      now: (inAll[0] ?? []).filter((one) => inAll.every((it) => it.includes(one))),
      ...(first.state === "unseen" && {
        why: measured.has(first.spots[0] ?? "")
          ? "the data was not found in the new interface under this name"
          : "this page could not be opened now",
      }),
    });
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
    add(`can ${id}`, {
      signs: gone.map((spot) => `can ${id} @ ${spot}`),
      state: isMeasured ? (others.length > 0 ? "elsewhere" : "gone") : "unseen",
      what: whatOf(id).replace(/\.$/, ""),
      where: gone,
      now: others,
      needs: id,
      ...(!isMeasured && { why: "this page could not be opened now" }),
    });
  }

  // Counts, and whether they are said when they are nought.
  const lostCounts = new Map<string, string[]>();
  for (const { label, on } of before.counts) {
    const same = after.counts.filter((one) => plain(one.label) === plain(label));
    const own = same.flatMap((one) => one.on);
    const gone = on.filter((spot) => measured.has(spot) && !own.includes(spot));
    there.facts += on.length - gone.length;
    if (gone.length > 0)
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
  flows: Recorded["flows"],
  unpressed: string[] = [],
): Compared {
  const result: Compared = {
    there: { wiring: 0, flows: 0, facts: 0 },
    items: [],
    differences: [],
  };
  compareWiring(before, after, result, unpressed);
  compareFlows(before, flows, result);
  compareFacts(before, after, result);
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
