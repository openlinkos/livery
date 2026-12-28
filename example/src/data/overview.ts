import { day, hour, minute, now, seeded } from "../now.ts";
import { text } from "../text.ts";
import type { Experiment, Range } from "./experiments.ts";
import type { Flight } from "./flights.ts";
import { type Party, type Stock, stockStateOf } from "./supplies.ts";
import { told } from "./words.ts";

export interface Course {
  key: "readings" | "power" | "water" | "data";
  unit: string;
  /** The two parts that every bar is made of. */
  parts: [string, string];
  total: number;
  before: number;
  bars: { from: number; to: number; values: [number, number] }[];
}

const shape: Record<Range, { count: number; step: number }> = {
  "24h": { count: 48, step: 30 * minute },
  "7d": { count: 42, step: 4 * hour },
  "30d": { count: 30, step: day },
};

const amounts = told({
  readings: { unit: "", hourly: 402, share: 0.965, wave: 0.03, noise: 0.05, digits: 0 },
  power: { unit: "kilowatt hours", hourly: 121, share: 0.38, wave: 0.2, noise: 0.14, digits: 0 },
  water: { unit: "litres", hourly: 96, share: 0.74, wave: 0.55, noise: 0.25, digits: 0 },
  data: { unit: "GB", hourly: 0.86, share: 0.81, wave: 0.12, noise: 0.35, digits: 1 },
} as const);

/** What the station measured, used and sent over a range, and how that went. */
export function coursesOf(range: Range, parts: Record<Course["key"], [string, string]>): Course[] {
  const { count, step } = shape[range];
  const start = Math.floor(now / step) * step - (count - 1) * step;
  return (Object.keys(amounts) as Course["key"][]).map((key) => {
    const { unit, hourly, share, wave, noise, digits } = amounts[key];
    const random = seeded(`${key}-${range}`);
    const round = (value: number) => Math.round(value * 10 ** digits) / 10 ** digits;
    const bars = Array.from({ length: count }, (_, index) => {
      const from = start + index * step;
      const clock = step === day ? 0 : Math.sin((((from % day) / day) * 2 - 0.7) * Math.PI);
      const stopped = key === "readings" && from >= now - 4.2 * hour ? 0.83 : 1;
      const partly = index === count - 1 ? Math.max(0.35, (now - from) / step) : 1;
      const whole =
        hourly * (step / hour) * (1 + clock * wave + (random() - 0.5) * noise) * stopped * partly;
      const first = Math.min(0.99, share * (1 + (random() - 0.5) * noise));
      return {
        from,
        to: from + step,
        values: [round(whole * first), round(whole * (1 - first))] as [number, number],
      };
    });
    const total = round(bars.reduce((sum, bar) => sum + bar.values[0] + bar.values[1], 0));
    return {
      key,
      unit,
      parts: parts[key],
      total,
      before: round(total * (0.94 + random() * 0.1)),
      bars,
    };
  });
}

export interface ToHandle {
  id: string;
  kind: "experiment" | "party" | "flight" | "stock";
  name: string;
  what: string;
  urgent: boolean;
  since: number | null;
  to: string;
}

const stockWords = told({
  low: "Low",
  out: "None left",
  expiring: "Expires in 24 days",
  enough: "",
} as const);

export interface Handled {
  experiments: Experiment[];
  flights: Flight[];
  stock: Stock[];
  parties: Party[];
}

/** What somebody has to see to, the most urgent first. */
export function toHandleOf({ experiments, flights, stock, parties }: Handled): ToHandle[] {
  const everything: ToHandle[] = [
    ...parties
      .filter((one) => one.state === "late")
      .map(
        (one): ToHandle => ({
          id: one.id,
          kind: "party",
          name: one.name,
          what: told("Missed the 10:00 radio check"),
          urgent: true,
          since: now - 24 * minute,
          to: `/field-parties/${one.id}`,
        }),
      ),
    ...experiments
      .filter((one) => one.state === "stopped" || one.state === "gaps")
      .map(
        (one): ToHandle => ({
          id: one.id,
          kind: "experiment",
          name: one.name,
          what: one.reason ?? "",
          urgent: one.state === "stopped",
          since: one.since,
          to: `/experiments/${one.id}`,
        }),
      ),
    ...flights
      .filter((one) => one.state === "holding")
      .map(
        (one): ToHandle => ({
          id: one.id,
          kind: "flight",
          name: text.flights.bound(one.id, one.to),
          what: one.reason ?? "",
          urgent: false,
          since: null,
          to: `/flights/${one.id}`,
        }),
      ),
    ...stock
      .filter((one) => stockStateOf(one) !== "enough" && !one.ordered)
      .map(
        (one): ToHandle => ({
          id: one.id,
          kind: "stock",
          name: one.name,
          what: stockWords[stockStateOf(one)],
          urgent: stockStateOf(one) === "out",
          since: null,
          to: `/stock/${one.id}`,
        }),
      ),
  ];
  return everything.toSorted((a, b) => Number(b.urgent) - Number(a.urgent));
}
