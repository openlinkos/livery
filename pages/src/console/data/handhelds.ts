import { ago, days, hours, minutes } from "./clock.ts";
import { people } from "./people.ts";
import { chance } from "./random.ts";

/** In what condition a scanner is that people in a depot carry with them. */
export type HandheldCondition = "ready" | "low" | "silent" | "locked";

export interface Handheld {
  readonly id: string;
  readonly name: string;
  readonly model: string;
  readonly depot: string;
  readonly condition: HandheldCondition;
  /** Who has it, or nobody: it is in its charger. */
  readonly holder: string | null;
  /** In percent, or `null` while it is silent. */
  readonly battery: number | null;
  /** Parcels since midnight. */
  readonly scans: number;
  readonly seen: string;
}

export const depots = ["Berlin Nord", "Leipzig", "Rotterdam", "Santos", "上海青浦"] as const;

const hands = people.filter(({ teams }) => teams.includes("depots")).map(({ name }) => name);

function handheld(index: number): Handheld {
  const luck = chance(index * 71 + 5);
  const condition: HandheldCondition = luck.is(0.82)
    ? "ready"
    : luck.pick(["low", "low", "silent", "locked"]);
  const isOut = luck.is(0.7);
  return {
    id: `h-${index + 1}`,
    name: `HH-${String(1040 + index * 7)}`,
    model: luck.pick(["Pocket scanner", "Pocket scanner", "Wrist scanner", "Ring scanner"]),
    depot: luck.pick(depots),
    condition,
    holder: isOut ? luck.pick(hands) : null,
    battery:
      condition === "silent" ? null : condition === "low" ? luck.whole(4, 14) : luck.whole(31, 100),
    scans: isOut ? luck.whole(40, 930) : 0,
    seen: ago(condition === "silent" ? luck.whole(hours(3), days(4)) : luck.whole(5, minutes(12))),
  };
}

export const handhelds: readonly Handheld[] = Array.from({ length: 46 }, (_, index) =>
  handheld(index),
);
