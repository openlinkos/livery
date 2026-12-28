import { day, now } from "../now.ts";
import { told } from "./words.ts";

export type StockKind = "fuel" | "food" | "medical" | "spares" | "science" | "house";
export type StockState = "enough" | "low" | "out" | "expiring";

export interface Stock {
  id: string;
  name: string;
  kind: StockKind;
  place: string;
  amount: number;
  capacity: number;
  /** An order is due when the amount falls below this. */
  minimum: number;
  unit: string;
  /** How much is used in a day. */
  use: number;
  expires?: number;
  /** The order that brings more of it. */
  ordered?: string;
}

const inDays = (days: number) => now + days * day;

export const stock: Stock[] = told<Stock[]>([
  {
    id: "oil-filters",
    name: "Generator oil filters",
    kind: "spares",
    place: "Workshop, shelf 4",
    amount: 0,
    capacity: 24,
    minimum: 6,
    unit: "pieces",
    use: 0.14,
  },
  {
    id: "diesel",
    name: "Diesel",
    kind: "fuel",
    place: "Tank farm",
    amount: 61400,
    capacity: 240000,
    minimum: 72000,
    unit: "litres",
    use: 1180,
  },
  {
    id: "coffee",
    name: "Coffee",
    kind: "food",
    place: "Dry store",
    amount: 11,
    capacity: 90,
    minimum: 20,
    unit: "kg",
    use: 0.9,
  },
  {
    id: "antibiotics",
    name: "Antibiotics, broad spectrum",
    kind: "medical",
    place: "Surgery, cabinet 2",
    amount: 40,
    capacity: 60,
    minimum: 20,
    unit: "courses",
    use: 0.02,
    expires: inDays(24),
  },
  {
    id: "aviation-fuel",
    name: "Aviation fuel",
    kind: "fuel",
    place: "Airstrip depot",
    amount: 48200,
    capacity: 80000,
    minimum: 20000,
    unit: "litres",
    use: 640,
  },
  {
    id: "water",
    name: "Drinking water",
    kind: "house",
    place: "Melt tank",
    amount: 14800,
    capacity: 20000,
    minimum: 6000,
    unit: "litres",
    use: 120,
  },
  {
    id: "flour",
    name: "Flour",
    kind: "food",
    place: "Dry store",
    amount: 410,
    capacity: 600,
    minimum: 120,
    unit: "kg",
    use: 3.2,
  },
  {
    id: "vegetables",
    name: "Frozen vegetables",
    kind: "food",
    place: "Snow cellar",
    amount: 690,
    capacity: 900,
    minimum: 200,
    unit: "kg",
    use: 6.1,
  },
  {
    id: "oxygen",
    name: "Medical oxygen",
    kind: "medical",
    place: "Surgery",
    amount: 9,
    capacity: 12,
    minimum: 4,
    unit: "bottles",
    use: 0.01,
  },
  {
    id: "belts",
    name: "Snowmobile belts",
    kind: "spares",
    place: "Garage",
    amount: 14,
    capacity: 20,
    minimum: 5,
    unit: "pieces",
    use: 0.08,
  },
  {
    id: "helium",
    name: "Helium for balloons",
    kind: "science",
    place: "Balloon shed",
    amount: 38,
    capacity: 60,
    minimum: 15,
    unit: "gas cylinders",
    use: 0.33,
  },
  {
    id: "core-bags",
    name: "Core sleeves, 1 m",
    kind: "science",
    place: "Cold laboratory",
    amount: 260,
    capacity: 400,
    minimum: 80,
    unit: "pieces",
    use: 6,
  },
  {
    id: "gloves",
    name: "Gloves for −40 °C",
    kind: "house",
    place: "Clothing store",
    amount: 31,
    capacity: 40,
    minimum: 12,
    unit: "pairs",
    use: 0.05,
  },
  {
    id: "propane",
    name: "Propane for field stoves",
    kind: "fuel",
    place: "Field store",
    amount: 46,
    capacity: 60,
    minimum: 15,
    unit: "bottles",
    use: 0.4,
  },
]);

export const stockStateOf = (item: Stock): StockState => {
  if (item.amount === 0) return "out";
  if (item.expires && item.expires < now + 30 * day) return "expiring";
  if (item.amount < item.minimum) return "low";
  return "enough";
};

/** How many days an item lasts at the present use. */
export const lastsOf = (item: Stock) => item.amount / item.use;

export type OrderState =
  "asked" | "approved" | "bought" | "customs" | "packed" | "arriving" | "received" | "returned";

export interface Order {
  id: string;
  what: string;
  items: number;
  weight: number;
  state: OrderState;
  flight: string | null;
  arrives: number;
  by: string;
  /** When it came to each state so far. */
  reached: Partial<Record<OrderState, number>>;
}

/** The way of an order from the first word to the empty boxes on their way back. */
export const orderCourse: OrderState[] = [
  "asked",
  "approved",
  "bought",
  "customs",
  "packed",
  "arriving",
  "received",
  "returned",
];

const order = (
  id: string,
  what: string,
  items: number,
  weight: number,
  flight: string | null,
  arrives: number,
  by: string,
  /** How many days ago it came to each state. */
  days: number[],
): Order => ({
  id,
  what,
  items,
  weight,
  flight,
  arrives: inDays(arrives),
  by,
  state: orderCourse[days.length - 1] ?? "asked",
  reached: Object.fromEntries(days.map((ago, index) => [orderCourse[index], inDays(-ago)])),
});

export const orders: Order[] = told<Order[]>([
  order("PO-1192", "Snowmobile tracks", 4, 188, null, 37, "petrov", [1]),
  order("PO-1191", "Greenhouse lamps", 24, 62, null, 37, "quispe", [2]),
  order("PO-1190", "Timber and fixings", 31, 720, null, 23, "petrov", [9, 6]),
  order("PO-1193", "Diesel, winter grade", 1, 9400, null, 23, "drozd", [4, 1]),
  order("PO-1188", "Medicines", 12, 38, null, 9, "farahani", [16, 14, 11]),
  order("PO-1189", "Seismometer batteries", 6, 164, null, 9, "harada", [15, 13, 8]),
  order("PO-1184", "Weather balloons", 40, 96, null, 9, "okonkwo", [30, 28, 21, 12, 3]),
  order("PO-1187", "Generator spares", 9, 210, "FS-216", 1, "drozd", [24, 23, 19, 9, 5, 1]),
  order(
    "PO-1186",
    "Dry food for December",
    64,
    1480,
    "FS-216",
    1,
    "quispe",
    [26, 25, 20, 10, 4, 1],
  ),
  order(
    "PO-1185",
    "Coffee, tea and sugar",
    5,
    96,
    "FS-212",
    -3,
    "quispe",
    [40, 39, 33, 20, 9, 5, 3],
  ),
  order("PO-1183", "Fuel hoses", 3, 74, "FS-212", -3, "drozd", [44, 41, 35, 21, 9, 5, 3]),
  order(
    "PO-1179",
    "Helium for balloons",
    24,
    1320,
    "FS-209",
    -11,
    "okonkwo",
    [70, 68, 60, 44, 30, 12, 11, 3],
  ),
]);

export interface Party {
  id: string;
  name: string;
  place: string;
  leader: string;
  members: string[];
  purpose: string;
  left: number;
  back: number;
  /** Hours between two radio checks. */
  every: number;
  state: "well" | "late" | "returning";
  checks: ("made" | "late" | "missed" | "due")[];
}

/** A thing that was taken outside, weighed and labelled. */
export interface Sample {
  id: string;
  name: string;
  kind: SampleKind;
  /** The experiment that it belongs to. */
  source: string;
  weight: number;
  place: string;
  taken: number;
}
export type SampleKind = "ice" | "snow" | "air" | "water" | "rock";

export const parties: Party[] = told<Party[]>([
  {
    id: "line-a",
    name: "Line A traverse",
    place: "Stake 22, 26 km",
    leader: "bakke",
    members: ["bakke"],
    purpose: "Reading the snow stakes",
    left: inDays(-4),
    back: inDays(3),
    every: 6,
    state: "late",
    checks: [...Array(14).fill("made"), "late", "missed"] as Party["checks"],
  },
  {
    id: "borehole",
    name: "Borehole camp",
    place: "14 km",
    leader: "arrieta",
    members: ["arrieta", "brandt"],
    purpose: "Drilling to 60 metres",
    left: inDays(-9),
    back: inDays(12),
    every: 6,
    state: "well",
    checks: [...Array(11).fill("made"), "late", ...Array(24).fill("made")] as Party["checks"],
  },
  {
    id: "cape-ansgar",
    name: "Cape Ansgar",
    place: "31 km",
    leader: "marchetti",
    members: ["marchetti", "vanwyk"],
    purpose: "Counting the Emperor colony",
    left: inDays(-7),
    back: inDays(5),
    every: 6,
    state: "well",
    checks: Array(28).fill("made") as Party["checks"],
  },
]);
