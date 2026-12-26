export interface Workspace {
  readonly name: string;
  readonly address: string;
  readonly contact: string;
  readonly language: string;
  readonly zone: string;
  /** For how many days measurements are kept. */
  readonly keep: string;
  /** What one is told of at night: `severe` or `all`. */
  readonly nights: string;
}

export const workspace: Workspace = {
  name: "Brindle Parcels",
  address: "brindle",
  contact: "platform@example.com",
  language: "en",
  zone: "Europe/Berlin",
  keep: "90",
  nights: "severe",
};

export const zones = [
  "Europe/Berlin",
  "Asia/Shanghai",
  "Asia/Singapore",
  "America/New_York",
  "America/Sao_Paulo",
  "UTC",
] as const;

/** Parts of the product that not every workspace has. */
export type Module = "routes" | "customs" | "claims" | "vehicles" | "partners" | "invoices";

export const modules: readonly Module[] = [
  "routes",
  "customs",
  "claims",
  "vehicles",
  "partners",
  "invoices",
];

export const workspaces = [
  { id: "brindle", name: "Brindle Parcels" },
  { id: "brindle-labs", name: "Brindle Labs" },
  { id: "brindle-china", name: "布林德物流（上海）" },
] as const;
