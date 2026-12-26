import { day, now } from "../now.ts";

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
}

const inDays = (days: number) => now + days * day;

export const stock: Stock[] = [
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
    unit: "bottles",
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
];

export const stockStateOf = (item: Stock): StockState => {
  if (item.amount === 0) return "out";
  if (item.expires && item.expires < now + 30 * day) return "expiring";
  if (item.amount < item.minimum) return "low";
  return "enough";
};

/** How many days an item lasts at the present use. */
export const lastsOf = (item: Stock) => item.amount / item.use;

export type OrderState = "open" | "packed" | "arriving" | "received";

export interface Order {
  id: string;
  what: string;
  items: number;
  weight: number;
  state: OrderState;
  flight: string | null;
  arrives: number;
  by: string;
}

export const orders: Order[] = [
  {
    id: "PO-1187",
    what: "Generator spares",
    items: 9,
    weight: 210,
    state: "arriving",
    flight: "FS-216",
    arrives: inDays(1),
    by: "drozd",
  },
  {
    id: "PO-1186",
    what: "Dry food for December",
    items: 64,
    weight: 1480,
    state: "arriving",
    flight: "FS-216",
    arrives: inDays(1),
    by: "quispe",
  },
  {
    id: "PO-1188",
    what: "Medicines",
    items: 12,
    weight: 38,
    state: "packed",
    flight: null,
    arrives: inDays(9),
    by: "farahani",
  },
  {
    id: "PO-1189",
    what: "Seismometer batteries",
    items: 6,
    weight: 164,
    state: "packed",
    flight: null,
    arrives: inDays(9),
    by: "harada",
  },
  {
    id: "PO-1190",
    what: "Timber and fixings",
    items: 31,
    weight: 720,
    state: "open",
    flight: null,
    arrives: inDays(23),
    by: "petrov",
  },
  {
    id: "PO-1185",
    what: "Coffee, tea and sugar",
    items: 5,
    weight: 96,
    state: "received",
    flight: "FS-212",
    arrives: inDays(-3),
    by: "quispe",
  },
];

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

export const parties: Party[] = [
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
];
