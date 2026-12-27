import type {
  Craft,
  ExperimentState,
  Field,
  FlightState,
  OrderState,
  Party,
  Reading,
  SampleKind,
  StockKind,
  StockState,
  ToHandle,
  Whereabouts,
  Window,
} from "@openlinkos/livery-example";
import {
  Activity,
  Bird,
  ClipboardCheck,
  CloudSun,
  Cross,
  Droplets,
  FlaskConical,
  Fuel,
  Gem,
  HandCoins,
  Helicopter,
  House,
  type LucideIcon,
  Magnet,
  MountainSnow,
  Package,
  PackageCheck,
  PackageOpen,
  Plane,
  PlaneTakeoff,
  RadioTower,
  ShoppingCart,
  Snowflake,
  Stamp,
  Telescope,
  Truck,
  Undo2,
  Waves,
  Wheat,
  Wind,
  Wrench,
} from "lucide-react";
import type { BeatTone } from "../components/heartbeat";
import type { Tone } from "../components/state";

/** The drawing and the hue of each kind, and the tone of each state. They are decided here once. */
interface Kind {
  icon: LucideIcon;
  hue: number;
}

export const fieldKinds: Record<Field, Kind> = {
  glaciology: { icon: MountainSnow, hue: 230 },
  meteorology: { icon: CloudSun, hue: 200 },
  seismology: { icon: Activity, hue: 45 },
  atmosphere: { icon: Wind, hue: 165 },
  astronomy: { icon: Telescope, hue: 300 },
  biology: { icon: Bird, hue: 335 },
  oceanography: { icon: Waves, hue: 262 },
  magnetism: { icon: Magnet, hue: 75 },
};

export const craftKinds: Record<Craft, Kind> = {
  "cargo-plane": { icon: Plane, hue: 262 },
  "ski-plane": { icon: PlaneTakeoff, hue: 165 },
  helicopter: { icon: Helicopter, hue: 45 },
};

export const stockKinds: Record<StockKind, Kind> = {
  fuel: { icon: Fuel, hue: 45 },
  food: { icon: Wheat, hue: 75 },
  medical: { icon: Cross, hue: 335 },
  spares: { icon: Wrench, hue: 262 },
  science: { icon: FlaskConical, hue: 300 },
  house: { icon: House, hue: 200 },
};

export const sampleKinds: Record<SampleKind, Kind> = {
  ice: { icon: Gem, hue: 230 },
  snow: { icon: Snowflake, hue: 200 },
  air: { icon: Wind, hue: 165 },
  water: { icon: Droplets, hue: 262 },
  rock: { icon: MountainSnow, hue: 75 },
};
/** The signs of the choices in a form, by what they are kinds of. */
export const signs: Record<"craft" | "stock" | "sample", Record<string, Kind>> = {
  craft: craftKinds,
  stock: stockKinds,
  sample: sampleKinds,
};

/** An order has one kind, so its drawing says how far it is. */
export const orderIcons: Record<OrderState, LucideIcon> = {
  asked: ShoppingCart,
  approved: ClipboardCheck,
  bought: HandCoins,
  customs: Stamp,
  packed: PackageOpen,
  arriving: Truck,
  received: PackageCheck,
  returned: Undo2,
};
export const orderTones: Record<OrderState, Tone> = {
  asked: "warning",
  approved: "neutral",
  bought: "neutral",
  customs: "neutral",
  packed: "neutral",
  arriving: "info",
  received: "success",
  returned: "neutral",
};

export const handleIcons: Record<ToHandle["kind"], LucideIcon> = {
  party: RadioTower,
  experiment: Activity,
  flight: Plane,
  stock: Package,
};

export const experimentTones: Record<ExperimentState, Tone> = {
  recording: "success",
  gaps: "warning",
  stopped: "danger",
  paused: "neutral",
};
export const flightTones: Record<FlightState, Tone> = {
  holding: "warning",
  planned: "neutral",
  ready: "success",
  flying: "info",
  landed: "neutral",
  cancelled: "neutral",
};
export const stockTones: Record<StockState, Tone> = {
  enough: "success",
  low: "warning",
  out: "danger",
  expiring: "warning",
};
export const partyTones: Record<Party["state"], Tone> = {
  well: "success",
  late: "danger",
  returning: "info",
};
export const placeTones: Record<Whereabouts, Tone> = {
  station: "success",
  field: "info",
  travelling: "neutral",
};

export const readingBeats: Record<Reading, BeatTone> = {
  complete: "fine",
  partial: "partly",
  missing: "wrong",
  paused: "paused",
  none: "none",
};
export const windowBeats: Record<Window, BeatTone> = {
  open: "fine",
  marginal: "partly",
  closed: "wrong",
};
export const checkBeats: Record<Party["checks"][number], BeatTone> = {
  made: "fine",
  late: "partly",
  missed: "wrong",
  due: "none",
};
