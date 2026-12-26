import { ago, days, hours, minutes } from "./clock.ts";
import { chance } from "./random.ts";

export type Role = "owner" | "admin" | "operator" | "viewer";

/** Who can do something: a person, or a program that acts by itself. */
export interface Actor {
  readonly id: string;
  readonly name: string;
  readonly kind: "person" | "agent";
}

export interface Person extends Actor {
  readonly kind: "person";
  readonly email: string;
  readonly role: Role;
  readonly teams: readonly string[];
  readonly secondFactor: boolean;
  readonly lastSeen: string | null;
}

export interface Invitation {
  readonly id: string;
  readonly email: string;
  readonly role: Role;
  readonly by: string;
  readonly expires: string;
}

export interface Team {
  readonly id: string;
  readonly name: string;
  readonly members: number;
  readonly machines: number;
}

export const teams: readonly Team[] = [
  { id: "platform", name: "Platform", members: 7, machines: 1284 },
  { id: "tracking", name: "Tracking", members: 9, machines: 212 },
  { id: "depots", name: "Depots", members: 18, machines: 641 },
  { id: "billing", name: "Billing", members: 5, machines: 38 },
  { id: "shanghai", name: "上海仓储", members: 11, machines: 174 },
  { id: "on-call", name: "On call", members: 6, machines: 1284 },
];

const person = (
  id: string,
  name: string,
  role: Role,
  memberOf: readonly string[],
  lastSeen: string | null,
  secondFactor = true,
): Person => ({
  id,
  name,
  kind: "person",
  email: `${id}@example.com`,
  role,
  teams: memberOf,
  secondFactor,
  lastSeen,
});

export const ines = person("ines", "Ines Okonwald", "owner", ["platform"], ago(40));

const known: readonly Person[] = [
  ines,
  person("tomasz", "Tomasz Wierling", "admin", ["platform", "on-call"], ago(minutes(4))),
  person("mei", "Mei Lindholt", "admin", ["tracking", "on-call"], ago(minutes(22))),
  person("shen", "沈知遥", "operator", ["shanghai", "on-call"], ago(hours(2))),
  person("ravi", "Ravi Castelmare", "operator", ["billing"], ago(hours(5)), false),
  person("noor", "Noor Haverkin", "operator", ["depots", "on-call"], ago(hours(19))),
  person(
    "maximiliane",
    "Maximiliane Featherstone-Wolkenstein",
    "operator",
    ["depots", "tracking", "platform"],
    ago(days(1)),
  ),
  person("jonah", "Jonah Abelsund", "viewer", ["billing"], ago(days(3)), false),
  person("lu", "陆闻笙", "viewer", ["shanghai"], ago(days(12))),
  person("caio", "Caio Brandmeer", "viewer", ["depots"], null, false),
];

const first = ["Lena", "Emre", "Sanne", "Ugo", "Dilnoza", "Per", "Yara", "Anouk", "Kofi"] as const;
const last = ["Tarnow", "Quist", "Belmarsh", "Oderholt", "Varga-Lund", "Imhoven"] as const;

/** Everybody in the workspace: ten that the pages name, and others who are in it as well. */
export const people: readonly Person[] = [
  ...known,
  ...first.flatMap((given, row) =>
    last.map((family, column) => {
      const luck = chance(row * 31 + column + 7);
      const id = `${given.toLowerCase()}-${family.toLowerCase()}`;
      return person(
        id,
        `${given} ${family}`,
        luck.pick(["operator", "operator", "viewer", "viewer", "viewer"]),
        [luck.pick(["tracking", "depots", "depots", "shanghai", "billing"])],
        luck.is(0.08) ? null : ago(luck.whole(minutes(30), days(40))),
        luck.is(0.8),
      );
    }),
  ),
];

export const invitations: readonly Invitation[] = [
  {
    id: "i-1",
    email: "wilma@example.com",
    role: "operator",
    by: "Tomasz Wierling",
    expires: ago(-days(5)),
  },
  {
    id: "i-2",
    email: "contractor.depot.north@example.com",
    role: "viewer",
    by: "Noor Haverkin",
    expires: ago(-days(2)),
  },
  {
    id: "i-3",
    email: "finance@example.com",
    role: "viewer",
    by: "Ines Okonwald",
    expires: ago(-hours(9)),
  },
];

export const agents = {
  deploy: { id: "deploy-bot", name: "deploy-bot", kind: "agent" },
  patch: { id: "patch-bot", name: "patch-bot", kind: "agent" },
  triage: { id: "triage-agent", name: "triage-agent", kind: "agent" },
} as const satisfies Record<string, Actor>;
