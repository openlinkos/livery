import { recordCount, recordPage } from "../data/records.ts";
import { AuditPage, type AuditPageProps } from "../pages/audit.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing } from "./shared.tsx";

const audit = (props: Partial<AuditPageProps> = {}) =>
  framed(
    "audit",
    <AuditPage
      records={recordPage(1, 25)}
      count={recordCount}
      pageSize={25}
      onPeriodChange={nothing}
      onReload={nothing}
      onExport={nothing}
      {...props}
    />,
  );

export const screens = {
  audit: () => audit(),
  "audit.record": () => audit({ defaultOpen: "r-18401" }),
  "audit.file": () => audit({ defaultOpen: "r-18398" }),
  "audit.no-match": () =>
    audit({
      records: [],
      count: 0,
      defaultSearch: "198.51.100.300",
      defaultFilters: { deed: ["key-revoked"] },
    }),
  "audit.loading": () => audit({ records: [], busy: true }),
  "audit.failed": () => audit({ records: [], failed: true }),
} satisfies Screens;
