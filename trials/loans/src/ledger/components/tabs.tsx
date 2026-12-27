import { Tabs as Base } from "@base-ui/react/tabs";
import type { ReactNode } from "react";
import { Glide } from "./glide";

export interface TabsProps {
  tabs: { value: string; label: string; count?: number; content: ReactNode }[];
  value: string;
  onChange: (value: string) => void;
  label: string;
}

/** Parts of one object that are not needed at the same time. The line under the chosen one slides. */
export function Tabs({ tabs, value, onChange, label }: TabsProps) {
  return (
    <Base.Root
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className="ledger-tabs"
    >
      <Glide className="ledger-tabs-row" render={<Base.List aria-label={label} />}>
        {tabs.map((tab) => (
          <Base.Tab key={tab.value} value={tab.value} className="ledger-tab">
            {tab.label}
            {tab.count !== undefined && <small>{tab.count}</small>}
          </Base.Tab>
        ))}
      </Glide>
      {tabs.map((tab) => (
        <Base.Panel key={tab.value} value={tab.value} className="ledger-tab-panel" tabIndex={-1}>
          {tab.content}
        </Base.Panel>
      ))}
    </Base.Root>
  );
}
