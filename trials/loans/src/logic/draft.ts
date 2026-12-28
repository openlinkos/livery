import { addDays, addMonths, type Day } from "./days";
import { whyNotFree } from "./loans";
import type { CollectionObject, Loan, Settings } from "./types";
import { longDay, many, money } from "./words";

/** What is filled in for a new loan. An empty number is null. */
export interface Draft {
  title: string;
  borrowerId: string | null;
  email: string;
  from: Day | null;
  to: Day | null;
  objectIds: string[];
  value: number | null;
  dampFrom: number | null;
  dampTo: number | null;
  warmFrom: number | null;
  warmTo: number | null;
  notes: string;
}

export type Errors<Fields> = Partial<Record<keyof Fields, string>>;

export const emptyDraft = (settings: Settings, objectIds: string[] = []): Draft => ({
  title: "",
  borrowerId: null,
  email: "",
  from: null,
  to: null,
  objectIds,
  value: null,
  dampFrom: settings.dampFrom,
  dampTo: settings.dampTo,
  warmFrom: settings.warmFrom,
  warmTo: settings.warmTo,
  notes: "",
});

export const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text.trim());

/** The first day on which a new loan can begin. */
export const earliest = (today: Day, settings: Settings) => addDays(today, settings.notice);

type Limits = Pick<Draft, "dampFrom" | "dampTo" | "warmFrom" | "warmTo">;

/** The limits of the climate, for a loan and for the settings. */
export function checkClimate(limits: Limits): Errors<Limits> {
  const errors: Errors<Limits> = {};
  const range = (
    from: keyof Limits,
    to: keyof Limits,
    least: number,
    most: number,
    unit: string,
  ) => {
    for (const key of [from, to]) {
      const value = limits[key];
      if (value === null || value < least || value > most)
        errors[key] = `Enter ${least} to ${most} ${unit}.`;
    }
    const [low, high] = [limits[from], limits[to]];
    if (!errors[from] && !errors[to] && low !== null && high !== null && low >= high)
      errors[to] = `Enter more than ${low} ${unit}.`;
  };
  range("dampFrom", "dampTo", 20, 80, "%");
  range("warmFrom", "warmTo", 5, 30, "°C");
  return errors;
}

export interface Known {
  loans: Loan[];
  objects: CollectionObject[];
  settings: Settings;
  today: Day;
}

export function checkDraft(
  draft: Draft,
  { loans, objects, settings, today }: Known,
): Errors<Draft> {
  const errors: Errors<Draft> = {};
  if (!draft.borrowerId) errors.borrowerId = "Choose who borrows.";
  if (!draft.title.trim()) errors.title = "Enter the name of the exhibition.";
  if (!isEmail(draft.email)) errors.email = "Enter an address such as name@museum.example.";

  const first = earliest(today, settings);
  if (!draft.from) errors.from = "Choose the first day.";
  else if (draft.from < first)
    errors.from = `Choose ${longDay(first)} or later. A loan needs ${many(settings.notice, "day")} of notice.`;
  if (!draft.to) errors.to = "Choose the last day.";
  else if (draft.from && draft.to <= draft.from)
    errors.to = `Choose a day after ${longDay(draft.from)}.`;
  else if (draft.from && draft.to > addMonths(draft.from, settings.longest))
    errors.to = `Choose ${longDay(addMonths(draft.from, settings.longest))} or earlier. A loan lasts ${many(settings.longest, "month")} at most.`;

  const chosen = objects.filter((object) => draft.objectIds.includes(object.id));
  if (chosen.length === 0) errors.objectIds = "Choose at least one object.";
  else {
    const taken = chosen.filter((object) => whyNotFree(object, draft.from, draft.to, loans, today));
    if (taken.length)
      errors.objectIds = `Take out what is not free: ${taken.map((object) => object.name).join("; ")}.`;
  }

  const worth = worthOf(draft.objectIds, objects);
  if (draft.value === null || draft.value <= 0)
    errors.value = "Enter the sum that the borrower insures.";
  else if (draft.value < worth)
    errors.value = `Enter ${money(worth)} or more, the value of the objects.`;

  return { ...errors, ...checkClimate(draft) };
}

export const worthOf = (ids: string[], objects: CollectionObject[]) =>
  objects
    .filter((object) => ids.includes(object.id))
    .reduce((sum, object) => sum + object.value, 0);

/** The number after the highest one of the year. */
export function nextId(loans: Loan[], today: Day) {
  const year = today.slice(0, 4);
  const numbers = loans
    .filter((loan) => loan.id.startsWith(year))
    .map((loan) => Number(loan.id.slice(5)));
  return `${year}-${String(Math.max(0, ...numbers) + 1).padStart(3, "0")}`;
}

/** A checked draft as a loan. */
export function loanFrom(
  draft: Draft,
  id: string,
  today: Day,
  who: { id: string; name: string },
): Loan {
  return {
    id,
    title: draft.title.trim(),
    borrowerId: draft.borrowerId ?? "",
    email: draft.email.trim(),
    staffId: who.id,
    objectIds: draft.objectIds,
    from: draft.from ?? today,
    to: draft.to ?? today,
    value: draft.value ?? 0,
    climate: {
      dampFrom: draft.dampFrom ?? 0,
      dampTo: draft.dampTo ?? 0,
      warmFrom: draft.warmFrom ?? 0,
      warmTo: draft.warmTo ?? 0,
    },
    notes: draft.notes.trim(),
    stage: "requested",
    requestedOn: today,
    alarms: [],
    events: [
      {
        id: `${id}-e1`,
        day: today,
        what: "Requested",
        detail: `Entered by ${who.name}`,
        who: who.name,
      },
    ],
    reports: [],
  };
}

/** Settings as they are filled in. An empty number is null. */
export type SettingsDraft = {
  [Key in keyof Settings]: Settings[Key] extends number ? number | null : Settings[Key];
};

export function checkSettings(draft: SettingsDraft): Errors<SettingsDraft> {
  const errors: Errors<SettingsDraft> = checkClimate(draft);
  const between = (
    key: "notice" | "longest" | "answer" | "remindBefore",
    least: number,
    most: number,
    unit: string,
  ) => {
    const value = draft[key];
    if (value === null || value < least || value > most)
      errors[key] = `Enter ${least} to ${most} ${unit}.`;
  };
  between("notice", 0, 365, "days");
  between("longest", 1, 60, "months");
  between("answer", 1, 90, "days");
  between("remindBefore", 1, 90, "days");
  return errors;
}
