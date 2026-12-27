import type {
  Craft,
  ExperimentState,
  Field,
  FlightState,
  OrderState,
  Party,
  Reading,
  SampleKind,
  Stock,
  StockKind,
  StockState,
  Whereabouts,
  WindowSpan,
} from "@openlinkos/livery-example";
import { conditions, format, hour, minute, now, text } from "@openlinkos/livery-example";
import type { Icon } from "@phosphor-icons/react";
import {
  AirplaneIcon,
  AirplaneTakeoffIcon,
  BirdIcon,
  CloudSunIcon,
  DropHalfIcon,
  DropIcon,
  FirstAidIcon,
  FlaskIcon,
  ForkKnifeIcon,
  GasPumpIcon,
  HouseIcon,
  IntersectThreeIcon,
  MagnetIcon,
  MountainsIcon,
  PlanetIcon,
  SnowflakeIcon,
  VibrateIcon,
  WindIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import type { Group } from "../components/list";
import type { SilhouetteProps } from "../components/silhouette";
import type { Tone } from "../lib/tone";

/** The sign of each kind, and the plane of each state. They are decided here once. */
export const fieldSigns: Record<Field, Icon> = {
  glaciology: MountainsIcon,
  meteorology: CloudSunIcon,
  seismology: VibrateIcon,
  atmosphere: WindIcon,
  astronomy: PlanetIcon,
  biology: BirdIcon,
  oceanography: DropIcon,
  magnetism: MagnetIcon,
};
export const craftSigns: Record<Craft, Icon> = {
  "cargo-plane": AirplaneIcon,
  "ski-plane": AirplaneTakeoffIcon,
  helicopter: WindIcon,
};
export const stockSigns: Record<StockKind, Icon> = {
  fuel: GasPumpIcon,
  food: ForkKnifeIcon,
  medical: FirstAidIcon,
  spares: WrenchIcon,
  science: FlaskIcon,
  house: HouseIcon,
};
export const sampleSigns: Record<SampleKind, Icon> = {
  ice: IntersectThreeIcon,
  snow: SnowflakeIcon,
  air: WindIcon,
  water: DropHalfIcon,
  rock: MountainsIcon,
};
/** The signs of the choices in a form, by what they are kinds of. */
export const signs: Record<"craft" | "stock" | "sample", Record<string, Icon>> = {
  craft: craftSigns,
  stock: stockSigns,
  sample: sampleSigns,
};

const groupsOf = <Key extends string>(words: Record<Key, string>, tones: [Key, Tone][]): Group[] =>
  tones.map(([key, tone]) => ({ key, tone, label: words[key] }));

/** The states of each list, in the order in which they need somebody. */
export const experimentGroups = groupsOf<ExperimentState>(text.experiments.states, [
  ["stopped", "danger"],
  ["gaps", "warning"],
  ["paused", "neutral"],
  ["recording", "success"],
]);
export const flightGroups = groupsOf<FlightState>(text.flights.states, [
  ["holding", "warning"],
  ["flying", "info"],
  ["ready", "success"],
  ["planned", "neutral"],
  ["landed", "neutral"],
  ["cancelled", "neutral"],
]);
export const stockGroups = groupsOf<StockState>(text.stock.states, [
  ["out", "danger"],
  ["low", "warning"],
  ["expiring", "warning"],
  ["enough", "success"],
]);
export const orderGroups = groupsOf<OrderState>(text.orders.states, [
  ["asked", "warning"],
  ["customs", "warning"],
  ["approved", "neutral"],
  ["bought", "neutral"],
  ["packed", "neutral"],
  ["arriving", "info"],
  ["received", "success"],
  ["returned", "neutral"],
]);
/** A sample has a kind and no state, so all groups have the plane of no state. */
export const sampleGroups = groupsOf<SampleKind>(text.samples.kinds, [
  ["ice", "neutral"],
  ["snow", "neutral"],
  ["air", "neutral"],
  ["water", "neutral"],
  ["rock", "neutral"],
]);
export const placeGroups = groupsOf<Whereabouts>(text.team.states, [
  ["field", "info"],
  ["station", "success"],
  ["travelling", "neutral"],
]);
export const partyGroups = groupsOf<Party["state"]>(text.parties.states, [
  ["late", "danger"],
  ["returning", "info"],
  ["well", "success"],
]);

/** The plane and the word of one state. */
export const groupOf = (groups: Group[], key: string): Group =>
  groups.find((group) => group.key === key) ?? { key, label: key, tone: "neutral" };

type Columns = SilhouetteProps["columns"];

/** Readings as a silhouette: what is missing is bitten out of it. */
export const readingColumns = (
  spans: { from: number; reading: Reading; share: number }[],
  moment = format.dateTime,
): Columns =>
  spans.map((span) => ({
    ...(span.reading === "paused"
      ? { share: 0.12, tone: "neutral" }
      : span.reading === "none"
        ? { share: 0 }
        : { share: span.share, missing: "danger" }),
    words: `${moment(span.from)}: ${text.experiments.readings[span.reading]}`,
  }));

/** Wind as a silhouette. An hour in which no aircraft can use the place is the plane of that state. */
export const windColumns = (spans: WindowSpan[]): Columns =>
  spans.map((span) => ({
    share: span.wind / 40,
    tone: span.window === "closed" ? "danger" : span.window === "marginal" ? "warning" : undefined,
    words: `${format.dateTime(span.from)}: ${span.wind} kn, ${text.flights.windows[span.window].toLowerCase()}`,
  }));

const checkedAt = (party: Party, index: number) =>
  now - 24 * minute - (party.checks.length - 1 - index) * party.every * hour;
/** Radio checks as a silhouette. */
export const checkColumns = (party: Party): Columns =>
  party.checks.map((check, index) => ({
    ...(check === "made"
      ? { share: 1 }
      : check === "late"
        ? { share: 0.5, missing: "warning" }
        : check === "missed"
          ? { share: 0, missing: "danger" }
          : { share: 0.12, tone: "neutral" }),
    words: `${format.dateTime(checkedAt(party, index))}: ${text.parties.checks[check]}`,
  }));

export const isWindy = conditions.wind > 25;
export const shareOf = (item: Stock) => item.amount / item.capacity;
