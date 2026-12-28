import { day, hour, minute, now, seeded } from "../now.ts";
import { type Order, orders } from "./supplies.ts";
import { told } from "./words.ts";

export type FlightState = "holding" | "planned" | "ready" | "flying" | "landed" | "cancelled";
export type Craft = "ski-plane" | "helicopter" | "cargo-plane";
export type Window = "open" | "marginal" | "closed";

export interface Flight {
  id: string;
  from: string;
  to: string;
  craft: Craft;
  state: FlightState;
  reason?: string;
  departs: number;
  length: number;
  people: string[];
  seats: number;
  cargo: number;
  limit: number;
  pilot: string;
}

const at = (days: number, hours: number, minutes = 0) =>
  Math.floor(now / day) * day + days * day + hours * hour + minutes * minute;

export const flights: Flight[] = told<Flight[]>([
  {
    id: "FS-214",
    from: "Fulmar Station",
    to: "Port Ansell",
    craft: "cargo-plane",
    state: "holding",
    reason: "Wind above 25 knots until 13:00",
    departs: at(0, 14, 30),
    length: 5 * hour + 40 * minute,
    people: ["okonkwo", "fernandes"],
    seats: 18,
    cargo: 2140,
    limit: 2600,
    pilot: "castellan",
  },
  {
    id: "FS-215",
    from: "Fulmar Station",
    to: "Borehole camp",
    craft: "helicopter",
    state: "ready",
    departs: at(0, 11, 15),
    length: 12 * minute,
    people: ["harada", "lindqvist"],
    seats: 4,
    cargo: 180,
    limit: 300,
    pilot: "parata",
  },
  {
    id: "FS-216",
    from: "Port Ansell",
    to: "Fulmar Station",
    craft: "cargo-plane",
    state: "planned",
    departs: at(1, 6, 0),
    length: 5 * hour + 55 * minute,
    people: ["nyberg", "castellan"],
    seats: 18,
    cargo: 2480,
    limit: 2600,
    pilot: "castellan",
  },
  {
    id: "FS-217",
    from: "Fulmar Station",
    to: "Plateau weather station",
    craft: "ski-plane",
    state: "planned",
    departs: at(1, 9, 30),
    length: 48 * minute,
    people: ["rahimi", "osei"],
    seats: 6,
    cargo: 340,
    limit: 900,
    pilot: "parata",
  },
  {
    id: "FS-218",
    from: "Fulmar Station",
    to: "Cape Ansgar",
    craft: "helicopter",
    state: "planned",
    departs: at(2, 10, 0),
    length: 26 * minute,
    people: ["lin"],
    seats: 4,
    cargo: 95,
    limit: 300,
    pilot: "parata",
  },
  {
    id: "FS-213",
    from: "Cape Ansgar",
    to: "Fulmar Station",
    craft: "helicopter",
    state: "flying",
    departs: at(0, 10, 5),
    length: 26 * minute,
    people: [],
    seats: 4,
    cargo: 60,
    limit: 300,
    pilot: "parata",
  },
  {
    id: "FS-212",
    from: "Port Ansell",
    to: "Fulmar Station",
    craft: "cargo-plane",
    state: "landed",
    departs: at(-3, 6, 10),
    length: 5 * hour + 48 * minute,
    people: ["castellan"],
    seats: 18,
    cargo: 2590,
    limit: 2600,
    pilot: "castellan",
  },
  {
    id: "FS-211",
    from: "Fulmar Station",
    to: "Line A, stake 22",
    craft: "ski-plane",
    state: "landed",
    departs: at(-4, 8, 40),
    length: 31 * minute,
    people: ["bakke"],
    seats: 6,
    cargo: 410,
    limit: 900,
    pilot: "parata",
  },
  {
    id: "FS-210",
    from: "Fulmar Station",
    to: "Plateau weather station",
    craft: "ski-plane",
    state: "cancelled",
    reason: "No visible horizon",
    departs: at(-6, 9, 0),
    length: 48 * minute,
    people: ["rahimi"],
    seats: 6,
    cargo: 220,
    limit: 900,
    pilot: "parata",
  },
  {
    id: "FS-209",
    from: "Port Ansell",
    to: "Fulmar Station",
    craft: "cargo-plane",
    state: "landed",
    departs: at(-11, 6, 0),
    length: 5 * hour + 52 * minute,
    people: ["lin", "mori", "marchetti", "vanwyk"],
    seats: 18,
    cargo: 1960,
    limit: 2600,
    pilot: "castellan",
  },
]);

export interface WindowSpan {
  from: number;
  to: number;
  window: Window;
  wind: number;
}

const station = told("Fulmar Station");
/** The places whose weather decides about flights, the station first. */
export const airstrips = told([
  "Fulmar Station",
  "Borehole camp",
  "Cape Ansgar",
  "Plateau weather station",
]);

/** Whether a flight can use a place in each of the next hours. */
export function windowOf(place: string, count = 48): WindowSpan[] {
  const random = seeded(`${place}-window`);
  const first = Math.floor(now / hour) * hour;
  return Array.from({ length: count }, (_, index) => {
    const from = first + index * hour;
    const base = place === station ? 27 - index * 1.9 + (index > 26 ? (index - 26) * 1.5 : 0) : 9;
    const wind = Math.max(4, Math.round(base + (random() - 0.5) * 5));
    return {
      from,
      to: from + hour,
      wind,
      window: wind > 25 ? "closed" : wind > 19 ? "marginal" : "open",
    };
  });
}

export interface Parcel {
  id: string;
  what: string;
  owner: string;
  weight: number;
  kind: "samples" | "waste" | "post" | "equipment";
}

/** A sheet that goes with a flight, such as its list of dangerous goods. */
export interface Paper {
  name: string;
  size: number;
}

export function cargoOf(flight: Flight, among: Order[] = orders): Parcel[] {
  if (flight.id === "FS-214") return loaded;
  const ordered = among
    .filter((one) => one.flight === flight.id)
    .map(
      (one): Parcel => ({
        id: one.id,
        what: one.what,
        owner: one.by,
        weight: one.weight,
        kind: "equipment",
      }),
    );
  const rest = flight.cargo - ordered.reduce((sum, one) => sum + one.weight, 0);
  if (rest <= 0) return ordered;
  return [
    ...ordered,
    {
      id: flight.id.replace("FS-", "B-"),
      what: told("Baggage and tools"),
      owner: flight.pilot,
      weight: rest,
      kind: "equipment",
    },
  ];
}
const loaded: Parcel[] = told<Parcel[]>([
  {
    id: "C-881",
    what: "Ice cores, 42 m, frozen",
    owner: "arrieta",
    weight: 940,
    kind: "samples",
  },
  { id: "C-882", what: "Aerosol filters", owner: "okonkwo", weight: 36, kind: "samples" },
  { id: "C-883", what: "Waste oil, four drums", owner: "drozd", weight: 760, kind: "waste" },
  { id: "C-884", what: "Sorted waste", owner: "quispe", weight: 312, kind: "waste" },
  { id: "C-885", what: "Post", owner: "fernandes", weight: 24, kind: "post" },
  {
    id: "C-886",
    what: "Gravimeter, for repair",
    owner: "brandt",
    weight: 68,
    kind: "equipment",
  },
]);
