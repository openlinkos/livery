import type { Craft } from "./data/flights.ts";
import type { Person } from "./data/people.ts";
import type { SampleKind, StockKind } from "./data/supplies.ts";
import { told } from "./data/words.ts";
import { day, now } from "./now.ts";
import {
  actions,
  limitOf,
  useExperiments,
  useFlights,
  useOrders,
  useParties,
  usePeople,
  useStock,
} from "./store.ts";
import { text } from "./text.ts";

/**
 * The short forms of the application as data: what they ask, what is wrong with an answer, and what is
 * saved. A style draws them with its own fields. The form of an experiment is longer, and each style
 * composes it itself.
 */
export type Answer = string | number | null;
export type Answers = Record<string, Answer>;

export interface Question {
  key: string;
  label: string;
  /** `name` is what the record will be called. A `day` is the number of milliseconds at which it begins. */
  kind: "name" | "text" | "choice" | "person" | "number" | "day" | "time" | "notes";
  help?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  /** What the kinds of a choice are the kinds of, so that a style can show their signs. */
  signs?: "craft" | "stock" | "sample";
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
}

export interface Form {
  /** Another form has another key, so that no answer goes from one to the next. */
  key: string;
  title: string;
  submit: string;
  /** Said when it is saved. */
  done: string;
  /** Where it was opened from. */
  back: string;
  /** Questions that belong together, in rows of one to three. */
  parts: { title: string; rows: Question[][] }[];
  first: Answers;
  /** What is wrong, by the key of the question. */
  wrongIn: (answers: Answers) => Record<string, string>;
  /** Saves it, and says at which address the result is. */
  save: (answers: Answers) => string;
}

const words = text.forms;
const listOf = (values: readonly string[]) => values.map((value) => ({ value, label: value }));
const optionsOf = (values: Record<string, string>) =>
  Object.entries(values).map(([value, label]) => ({ value, label }));
const startOf = (at: number) => Math.floor(at / day) * day;
const clockOf = (at: number) => new Date(at).toISOString().slice(11, 16);
const momentOf = (on: Answer, clock: Answer) =>
  Number(on) + Date.parse(`1970-01-01T${clock || "00:00"}:00Z`);
const needed =
  (needs: Record<string, string>) =>
  (answers: Answers): Record<string, string> =>
    Object.fromEntries(
      Object.entries(needs).filter(([key]) => {
        const answer = answers[key];
        return typeof answer === "string" ? !answer.trim() : answer === null;
      }),
    );
const string = (answer: Answer | undefined) => String(answer ?? "").trim();

/** The form at an address such as /flights/new or /stock/diesel/edit, if there is one. */
export function useFormAt(path: string): Form | undefined {
  const [flights, stock, orders, people, parties, experiments] = [
    useFlights(),
    useStock(),
    useOrders(),
    usePeople(),
    useParties(),
    useExperiments(),
  ];
  const [, page = "", id = "", edit] = path.split("/");
  const adds = id === "new" && !edit;
  if (!adds && edit !== "edit") return undefined;
  const back = adds ? `/${page}` : `/${page}/${id}`;

  if (page === "flights") {
    const one = flights.find((flight) => flight.id === id);
    if (!adds && !one) return undefined;
    const places = [
      ...new Set(flights.flatMap((flight) => [flight.from, flight.to])),
      ...text.form.places.filter((place) => !flights.some((flight) => flight.to === place)),
    ];
    const need = needed({ cargo: words.needNumber, pilot: words.needPilot, time: words.needTime });
    return {
      key: path,
      back,
      title: adds ? text.flights.add : `${text.flights.edit} ${id}`,
      submit: adds ? text.flights.add : text.save,
      done: adds ? words.flightAdded : text.saved,
      parts: [
        {
          title: words.route,
          rows: [
            [
              { key: "from", label: words.from, kind: "choice", options: listOf(places) },
              { key: "to", label: words.to, kind: "choice", options: listOf(places) },
            ],
            [
              { key: "on", label: text.flights.columns.departs, kind: "day" },
              { key: "time", label: words.time, kind: "time" },
            ],
          ],
        },
        {
          title: words.aircraft,
          rows: [
            [
              {
                key: "craft",
                label: words.aircraft,
                kind: "choice",
                options: optionsOf(text.flights.craft),
                signs: "craft",
              },
              { key: "pilot", label: text.flights.pilot, kind: "person" },
              {
                key: "cargo",
                label: text.flights.columns.cargo,
                kind: "number",
                unit: "kg",
                min: 0,
                max: 2600,
                step: 10,
              },
            ],
          ],
        },
        {
          title: words.reason,
          rows: [[{ key: "reason", label: words.reason, kind: "notes", help: words.reasonHelp }]],
        },
      ],
      first: {
        from: one?.from ?? text.station,
        to: one?.to ?? told("Borehole camp"),
        on: startOf(one?.departs ?? now + day),
        time: one ? clockOf(one.departs) : "09:00",
        craft: one?.craft ?? "helicopter",
        pilot: one?.pilot ?? null,
        cargo: one?.cargo ?? 0,
        reason: one?.reason ?? "",
      },
      wrongIn: (answers) => {
        const limit = limitOf(answers.craft as Craft);
        return {
          ...(answers.from === answers.to && { to: words.samePlace }),
          ...(Number(answers.cargo) > limit && { cargo: words.tooHeavy(limit) }),
          ...need(answers),
        };
      },
      save: (answers) => {
        const input = {
          from: string(answers.from),
          to: string(answers.to),
          craft: answers.craft as Craft,
          departs: momentOf(answers.on ?? now, answers.time ?? null),
          pilot: string(answers.pilot),
          cargo: Number(answers.cargo),
          reason: string(answers.reason) || undefined,
        };
        if (adds) return `/flights/${actions.addFlight(input).id}`;
        actions.editFlight(id, input);
        return back;
      },
    };
  }

  if (page === "stock") {
    const one = stock.find((item) => item.id === id);
    if (!adds && !one) return undefined;
    const need = needed({
      name: text.form.needName,
      place: words.needPlace,
      unit: words.needUnit,
      amount: words.needNumber,
      capacity: words.needNumber,
      minimum: words.needNumber,
      use: words.needNumber,
    });
    return {
      key: path,
      back,
      title: adds ? text.stock.add : words.editItem,
      submit: adds ? text.stock.add : text.save,
      done: adds ? words.itemAdded : text.saved,
      parts: [
        {
          title: text.stock.columns.item,
          rows: [
            [
              {
                key: "name",
                label: text.form.name,
                kind: "name",
                placeholder: words.placeholders.item,
              },
            ],
            [
              {
                key: "kind",
                label: words.kind,
                kind: "choice",
                options: optionsOf(text.stock.kinds),
                signs: "stock",
              },
              {
                key: "place",
                label: text.stock.columns.place,
                kind: "text",
                placeholder: words.placeholders.place,
              },
            ],
          ],
        },
        {
          title: text.stock.columns.amount,
          rows: [
            [
              { key: "amount", label: words.there, kind: "number", min: 0, max: 1e6 },
              { key: "capacity", label: words.room, kind: "number", min: 1, max: 1e6 },
              {
                key: "unit",
                label: words.unit,
                kind: "text",
                placeholder: words.placeholders.unit,
              },
            ],
            [
              { key: "minimum", label: words.minimum, kind: "number", min: 0, max: 1e6 },
              { key: "use", label: words.use, kind: "number", min: 0, max: 1e5 },
            ],
          ],
        },
      ],
      first: {
        name: one?.name ?? "",
        kind: one?.kind ?? "house",
        place: one?.place ?? "",
        amount: one?.amount ?? 10,
        capacity: one?.capacity ?? 40,
        minimum: one?.minimum ?? 5,
        unit: one?.unit ?? "",
        use: one?.use ?? 1,
      },
      wrongIn: (answers) => ({
        ...(Number(answers.amount) > Number(answers.capacity) && { amount: words.tooMuch }),
        ...need(answers),
      }),
      save: (answers) => {
        const input = {
          name: string(answers.name),
          kind: answers.kind as StockKind,
          place: string(answers.place),
          amount: Number(answers.amount),
          capacity: Number(answers.capacity),
          minimum: Number(answers.minimum),
          unit: string(answers.unit),
          use: Math.max(0.01, Number(answers.use)),
        };
        if (adds) return `/stock/${actions.addStock(input).id}`;
        actions.editStock(id, input);
        return back;
      },
    };
  }

  if (page === "orders") {
    const one = orders.find((order) => order.id === id);
    if (!adds && !one) return undefined;
    return {
      key: path,
      back,
      title: adds ? text.orders.add : `${text.flights.edit} ${id}`,
      submit: adds ? words.askFor : text.save,
      done: adds ? words.orderAdded : text.saved,
      parts: [
        {
          title: text.orders.columns.order,
          rows: [
            [
              {
                key: "what",
                label: words.what,
                kind: "name",
                placeholder: words.placeholders.order,
              },
            ],
            [
              { key: "by", label: text.orders.columns.by, kind: "person" },
              { key: "arrives", label: words.neededBy, kind: "day" },
            ],
            [
              { key: "items", label: text.orders.columns.items, kind: "number", min: 1, max: 999 },
              {
                key: "weight",
                label: text.orders.columns.weight,
                kind: "number",
                unit: "kg",
                min: 1,
                max: 20_000,
                step: 10,
              },
            ],
          ],
        },
      ],
      first: {
        what: one?.what ?? "",
        by: one?.by ?? "solheim",
        arrives: startOf(one?.arrives ?? now + 37 * day),
        items: one?.items ?? 1,
        weight: one?.weight ?? 20,
      },
      wrongIn: needed({
        what: words.needWhat,
        by: words.needPerson,
        items: words.needNumber,
        weight: words.needNumber,
      }),
      save: (answers) => {
        const input = {
          what: string(answers.what),
          by: string(answers.by),
          arrives: Number(answers.arrives),
          items: Number(answers.items),
          weight: Number(answers.weight),
        };
        if (adds) return `/orders/${actions.addOrder(input).id}`;
        actions.editOrder(id, input);
        return back;
      },
    };
  }

  if (page === "team") {
    const one = people.find((person) => person.id === id);
    if (!adds && !one) return undefined;
    return {
      key: path,
      back,
      title: adds ? text.team.add : words.editPerson,
      submit: adds ? text.team.add : text.save,
      done: adds ? words.personAdded : text.saved,
      parts: [
        {
          title: words.person,
          rows: [
            [
              {
                key: "name",
                label: text.form.name,
                kind: "name",
                placeholder: words.placeholders.person,
              },
            ],
            [
              {
                key: "role",
                label: words.role,
                kind: "text",
                placeholder: words.placeholders.role,
              },
              {
                key: "team",
                label: text.team.columns.team,
                kind: "choice",
                options: optionsOf(text.team.teams),
              },
            ],
            [
              {
                key: "callSign",
                label: text.team.facts.call,
                kind: "text",
                placeholder: words.placeholders.call,
              },
              {
                key: "room",
                label: text.team.facts.room,
                kind: "text",
                placeholder: words.placeholders.room,
              },
            ],
            [
              { key: "arrived", label: words.arrives, kind: "day" },
              { key: "leaves", label: text.team.columns.leaves, kind: "day" },
            ],
          ],
        },
      ],
      first: {
        name: one?.name ?? "",
        role: one?.role ?? "",
        team: one?.team ?? "Operations",
        callSign: one?.callSign ?? "",
        room: one?.room ?? "",
        arrived: startOf(one?.arrived ?? now + day),
        leaves: startOf(one?.leaves ?? now + 90 * day),
      },
      wrongIn: (answers) => ({
        ...(Number(answers.leaves) <= Number(answers.arrived) && { leaves: words.leavesFirst }),
        ...needed({
          name: text.form.needName,
          role: words.needRole,
          callSign: words.needCall,
          room: words.needRoom,
        })(answers),
      }),
      save: (answers) => {
        const input = {
          name: string(answers.name),
          role: string(answers.role),
          team: answers.team as Person["team"],
          callSign: string(answers.callSign),
          room: string(answers.room),
          arrived: Number(answers.arrived),
          leaves: Number(answers.leaves),
        };
        if (adds) return `/team/${actions.addPerson(input).id}`;
        actions.editPerson(id, input);
        return back;
      },
    };
  }

  if (page === "field-parties") {
    const one = parties.find((party) => party.id === id);
    if (!adds && !one) return undefined;
    return {
      key: path,
      back,
      title: adds ? text.parties.add : words.editParty,
      submit: adds ? text.parties.add : text.save,
      done: adds ? words.partyAdded : text.saved,
      parts: [
        {
          title: text.parties.columns.name,
          rows: [
            [
              {
                key: "name",
                label: text.form.name,
                kind: "name",
                placeholder: words.placeholders.party,
              },
            ],
            [
              {
                key: "place",
                label: text.form.place,
                kind: "text",
                placeholder: words.placeholders.partyPlace,
              },
              { key: "leader", label: words.leader, kind: "person" },
            ],
            [
              { key: "back", label: words.backOn, kind: "day" },
              {
                key: "every",
                label: words.checkEvery,
                kind: "number",
                unit: text.settings.station.hours,
                min: 1,
                max: 24,
              },
            ],
          ],
        },
        {
          title: words.purpose,
          rows: [[{ key: "purpose", label: words.purpose, kind: "notes" }]],
        },
      ],
      first: {
        name: one?.name ?? "",
        place: one?.place ?? "",
        leader: one?.leader ?? null,
        back: startOf(one?.back ?? now + 5 * day),
        every: one?.every ?? 6,
        purpose: one?.purpose ?? "",
      },
      wrongIn: needed({
        name: text.form.needName,
        place: words.needPlace,
        leader: words.needPerson,
        every: words.needNumber,
        purpose: words.needPurpose,
      }),
      save: (answers) => {
        const input = {
          name: string(answers.name),
          place: string(answers.place),
          leader: string(answers.leader),
          back: Number(answers.back),
          every: Number(answers.every),
          purpose: string(answers.purpose),
        };
        if (adds) return `/field-parties/${actions.addParty(input).id}`;
        actions.editParty(id, input);
        return back;
      },
    };
  }

  if (page === "samples" && adds) {
    return {
      key: path,
      back,
      title: text.samples.add,
      submit: text.samples.add,
      done: words.sampleAdded,
      parts: [
        {
          title: words.sample,
          rows: [
            [
              {
                key: "name",
                label: words.label,
                kind: "name",
                placeholder: words.placeholders.sample,
              },
            ],
            [
              {
                key: "kind",
                label: words.kind,
                kind: "choice",
                options: optionsOf(text.samples.kinds),
                signs: "sample",
              },
              {
                key: "source",
                label: text.experiments.one,
                kind: "choice",
                options: experiments.map((one) => ({ value: one.id, label: one.name })),
              },
            ],
            [
              {
                key: "weight",
                label: text.orders.columns.weight,
                kind: "number",
                unit: "g",
                min: 1,
                max: 100_000,
                step: 10,
              },
              {
                key: "place",
                label: words.keptIn,
                kind: "choice",
                options: listOf(told(["Cold laboratory", "Snow cellar", "Roof laboratory"])),
              },
              { key: "taken", label: words.taken, kind: "day" },
            ],
          ],
        },
      ],
      first: {
        name: "",
        kind: "ice",
        source: experiments[0]?.id ?? "",
        weight: 500,
        place: told("Cold laboratory"),
        taken: startOf(now),
      },
      wrongIn: needed({ name: words.needLabel, weight: words.needNumber }),
      save: (answers) => {
        actions.addSample({
          name: string(answers.name),
          kind: answers.kind as SampleKind,
          source: string(answers.source),
          weight: Number(answers.weight),
          place: string(answers.place),
          taken: Number(answers.taken),
        });
        return "/samples";
      },
    };
  }
  return undefined;
}
