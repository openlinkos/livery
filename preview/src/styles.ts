import type { ComponentType } from "react";

export interface StyleEntry {
  id: string;
  name: string;
  load: () => Promise<{ App: ComponentType }>;
}

/** The styles that the preview shows. A new style adds one line. */
export const styles: StyleEntry[] = [
  {
    id: "ledger",
    name: "Ledger",
    load: () => import("@openlinkos/livery-style-ledger/example/index.tsx"),
  },
  {
    id: "docket",
    name: "Docket",
    load: () => import("@openlinkos/livery-style-docket/example/index.tsx"),
  },
];
