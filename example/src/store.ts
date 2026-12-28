import { useMemo, useSyncExternalStore } from "react";
import {
  type Experiment,
  type ExperimentState,
  experiments as givenExperiments,
  type Note,
} from "./data/experiments.ts";
import {
  type Flight,
  type FlightState,
  flights as givenFlights,
  type Paper,
} from "./data/flights.ts";
import { toHandleOf } from "./data/overview.ts";
import { people as givenPeople, type Person } from "./data/people.ts";
import {
  orders as givenOrders,
  parties as givenParties,
  stock as givenStock,
  type Order,
  orderCourse,
  type Party,
  type Sample,
  type Stock,
} from "./data/supplies.ts";
import { told } from "./data/words.ts";
import { language, languages, speak } from "./language.ts";
import { day, hour, now } from "./now.ts";
import { text } from "./text.ts";

/** What the application knows. It is kept in memory, and a reload starts again. */
const given = {
  experiments: givenExperiments,
  flights: givenFlights,
  papers: {} as Record<string, Paper[]>,
  stock: givenStock,
  orders: givenOrders,
  people: givenPeople,
  parties: givenParties,
  samples: [] as Sample[],
  station: {
    name: text.station as string,
    code: told("Fulmar"),
    position: "74° 12′ S, 38° 06′ E",
    language: languages[language] as string,
    zone: text.settings.zones[0] as string,
    temperature: "celsius",
    wind: "knots",
    windLimit: 25,
    gustLimit: 35,
    check: 6 as number | null,
    shown: true,
    live: true,
  },
  notices: {
    stopped: true,
    missed: true,
    hold: false,
    daily: true,
    at: "07:00",
    weekly: false,
    night: "quiet",
  },
};
type Kept = typeof given;

let kept = given;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
/** Changes a part of what is known, and says how that part gets back to what it was. */
function change(part: Partial<Kept>): () => void {
  const before = Object.fromEntries(
    Object.keys(part).map((name) => [name, kept[name as keyof Kept]]),
  );
  const put = (next: object) => {
    kept = { ...kept, ...next };
    for (const listener of listeners) listener();
  };
  put(part);
  return () => put(before);
}

function useKept<Name extends keyof Kept>(name: Name): Kept[Name] {
  return useSyncExternalStore(
    subscribe,
    () => kept[name],
    () => given[name],
  );
}
export const useExperiments = () => useKept("experiments");
export const useFlights = () => useKept("flights");
export const usePapers = (flight: string) => useKept("papers")[flight] ?? [];
export const useStock = () => useKept("stock");
export const useOrders = () => useKept("orders");
export const usePeople = () => useKept("people");
export const useParties = () => useKept("parties");
export const useSamples = () => useKept("samples");
/** The settings of a page, as they were saved last. */
export const useSettings = <Name extends "station" | "notices">(name: Name) => useKept(name);

/** What somebody has to see to now, the most urgent first. */
export function useToHandle() {
  const [experiments, flights, stock, parties] = [
    useExperiments(),
    useFlights(),
    useStock(),
    useParties(),
  ];
  return useMemo(
    () => toHandleOf({ experiments, flights, stock, parties }),
    [experiments, flights, stock, parties],
  );
}

/** How many urgent things wait on each page, by the key of the page. */
export function useWaiting(): Record<string, number> {
  const urgent = useToHandle().filter((one) => one.urgent);
  const of = (kind: string) => urgent.filter((one) => one.kind === kind).length;
  return { experiments: of("experiment"), stock: of("stock"), parties: of("party") };
}

/** Looks a record up among those that are there now. */
export const personOf = (id: string): Person =>
  kept.people.find((one) => one.id === id) ?? (kept.people[0] as Person);
export const orderOf = (id: string | undefined) => kept.orders.find((one) => one.id === id);

/** A name in an address. A second thing with the same name gets a number. */
function idOf(name: string, taken: { id: string }[]): string {
  const id =
    name
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "") || "one";
  for (let number = 1; ; number += 1) {
    const next = number === 1 ? id : `${id}-${number}`;
    // "new" is the address of the form.
    if (next !== "new" && !taken.some((one) => one.id === next)) return next;
  }
}
/** The next number of a series, such as FS-220 after FS-219. */
function numberOf(prefix: string, taken: { id: string }[]): string {
  const numbers = taken.map((one) => Number(one.id.slice(prefix.length))).filter(Number.isFinite);
  return `${prefix}${Math.max(0, ...numbers) + 1}`;
}
const edited = <One extends { id: string }>(
  all: One[],
  id: string,
  input: NoInfer<Partial<One>>,
): One[] => all.map((one) => (one.id === id ? { ...one, ...input } : one));

/** Who is signed in. */
const you = "solheim";
/** What the history of an experiment says about a form that was saved. */
const noted = (what: string, { notes, files }: Partial<Experiment>): Note => ({
  at: now,
  who: you,
  what,
  detail:
    [notes, ...(files ?? []).map((file) => file.name)].filter(Boolean).join(", ") || undefined,
});

export type NewExperiment = Pick<
  Experiment,
  | "name"
  | "code"
  | "field"
  | "place"
  | "lead"
  | "every"
  | "notes"
  | "started"
  | "report"
  | "call"
  | "files"
>;
export type NewFlight = Pick<
  Flight,
  "from" | "to" | "craft" | "departs" | "pilot" | "cargo" | "reason"
>;
export type NewStock = Pick<
  Stock,
  "name" | "kind" | "place" | "amount" | "capacity" | "minimum" | "unit" | "use"
>;
export type NewOrder = Pick<Order, "what" | "items" | "weight" | "by" | "arrives">;
export type NewPerson = Pick<
  Person,
  "name" | "role" | "team" | "callSign" | "room" | "arrived" | "leaves"
>;
export type NewParty = Pick<Party, "name" | "place" | "leader" | "purpose" | "back" | "every">;
export type NewSample = Omit<Sample, "id">;

/** Seats, limit and hours of flight of each kind of aircraft. */
const craft = {
  "ski-plane": { seats: 6, limit: 900, length: 0.75 * hour },
  helicopter: { seats: 4, limit: 300, length: 0.4 * hour },
  "cargo-plane": { seats: 18, limit: 2600, length: 5.7 * hour },
};
export const limitOf = (kind: Flight["craft"]) => craft[kind].limit;

/** What the application can do. What can be taken back returns the way back. */
export const actions = {
  addExperiment(input: NewExperiment): Experiment {
    const made: Experiment = {
      ...input,
      id: idOf(input.name, kept.experiments),
      state: "recording",
      since: now,
      started: Math.max(now, input.started),
      log: [noted(told("Added"), input)],
    };
    change({ experiments: [made, ...kept.experiments] });
    return made;
  },
  editExperiment: (id: string, input: Partial<NewExperiment>) =>
    change({
      experiments: kept.experiments.map((one) =>
        one.id === id
          ? { ...one, ...input, log: [noted(told("Edited"), input), ...(one.log ?? [])] }
          : one,
      ),
    }),
  setExperiments(ids: string[], state: ExperimentState) {
    return change({
      experiments: kept.experiments.map((one) => {
        if (!ids.includes(one.id) || one.state === state) return one;
        const { reason: _reason, ...rest } = one;
        const note = { at: now, who: you, what: text.experiments.states[state], state };
        return { ...rest, state, since: now, log: [note, ...(one.log ?? [])] };
      }),
    });
  },
  removeExperiments: (ids: string[]) =>
    change({ experiments: kept.experiments.filter((one) => !ids.includes(one.id)) }),

  addFlight(input: NewFlight): Flight {
    const made: Flight = {
      ...input,
      ...craft[input.craft],
      id: numberOf("FS-", kept.flights),
      state: "planned",
      people: [],
    };
    change({ flights: [made, ...kept.flights] });
    return made;
  },
  editFlight: (id: string, input: Partial<NewFlight>) =>
    change({
      flights: edited(kept.flights, id, { ...input, ...(input.craft && craft[input.craft]) }),
    }),
  setFlight: (id: string, state: FlightState) =>
    change({ flights: edited(kept.flights, id, { state }) }),
  addPapers: (flight: string, papers: Paper[]) =>
    change({
      papers: { ...kept.papers, [flight]: [...(kept.papers[flight] ?? []), ...papers] },
    }),

  addStock(input: NewStock): Stock {
    const made: Stock = { ...input, id: idOf(input.name, kept.stock) };
    change({ stock: [made, ...kept.stock] });
    return made;
  },
  editStock: (id: string, input: Partial<NewStock>) =>
    change({ stock: edited(kept.stock, id, input) }),
  /** Orders as much of each item as there is room for. */
  orderStock(ids: string[]) {
    const items = kept.stock.filter((one) => ids.includes(one.id));
    const id = numberOf("PO-", kept.orders);
    const made: Order = {
      id,
      what: items.map((one) => one.name).join(", "),
      items: items.length,
      weight: items.length * 120,
      state: "asked",
      reached: { asked: now },
      flight: null,
      arrives: now + 37 * day,
      by: you,
    };
    const undo = change({
      orders: [made, ...kept.orders],
      stock: kept.stock.map((one) => (ids.includes(one.id) ? { ...one, ordered: id } : one)),
    });
    return { order: made, undo };
  },

  addOrder(input: NewOrder): Order {
    const made: Order = {
      ...input,
      id: numberOf("PO-", kept.orders),
      state: "asked",
      reached: { asked: now },
      flight: null,
    };
    change({ orders: [made, ...kept.orders] });
    return made;
  },
  editOrder: (id: string, input: Partial<NewOrder>) =>
    change({ orders: edited(kept.orders, id, input) }),
  /** Each of them goes one step on. What is at its last step stays there. */
  moveOrders: (ids: string[]) =>
    change({
      orders: kept.orders.map((one) => {
        const next = orderCourse[orderCourse.indexOf(one.state) + 1];
        if (!next || !ids.includes(one.id)) return one;
        return { ...one, state: next, reached: { ...one.reached, [next]: now } };
      }),
    }),

  addPerson(input: NewPerson): Person {
    const made: Person = {
      ...input,
      id: idOf(input.name, kept.people),
      whereabouts: "travelling",
      place: text.team.states.travelling,
      training: [],
    };
    change({ people: [made, ...kept.people] });
    return made;
  },
  editPerson: (id: string, input: Partial<NewPerson>) =>
    change({ people: edited(kept.people, id, input) }),

  addParty(input: NewParty): Party {
    const made: Party = {
      ...input,
      id: idOf(input.name, kept.parties),
      members: [input.leader],
      left: now,
      state: "well",
      checks: ["due"],
    };
    change({ parties: [made, ...kept.parties] });
    return made;
  },
  editParty: (id: string, input: Partial<NewParty>) =>
    change({ parties: edited(kept.parties, id, input) }),
  /** They answer, so the check that was missed is made. */
  callParties: (ids: string[]) =>
    change({
      parties: kept.parties.map((one) =>
        ids.includes(one.id) ? { ...one, state: "well", checks: [...one.checks, "made"] } : one,
      ),
    }),
  bringBack: (ids: string[]) =>
    change({
      parties: kept.parties.map((one) =>
        ids.includes(one.id) ? { ...one, state: "returning" } : one,
      ),
    }),

  addSample(input: NewSample): Sample {
    const made = { ...input, id: numberOf("S-", [{ id: "S-300" }, ...kept.samples]) };
    change({ samples: [made, ...kept.samples] });
    return made;
  },
  removeSample: (id: string) => change({ samples: kept.samples.filter((one) => one.id !== id) }),

  /** Another language begins with a new load of the page, and what was only in memory is as it was given. */
  saveStation(station: Kept["station"]) {
    const undo = change({ station });
    speak(station.language === languages.zh ? "zh" : "en");
    return undo;
  },
  saveNotices: (notices: Kept["notices"]) => change({ notices }),
  signIn: (email: string, password: string) => email.includes("@") && password.length >= 4,
};
