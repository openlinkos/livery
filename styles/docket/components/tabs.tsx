import { Tabs as Base } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

export interface TabsProps {
  /** `count` says how many things are inside. */
  tabs: { value: string; label: string; count?: number; content: ReactNode }[];
  value: string;
  onChange: (value: string) => void;
  /** What they are the parts of, for a screen reader. */
  label: string;
}

/** Parts of one matter that take turns in one plane. The chosen one has the tone of the plane and runs into it. */
export function Tabs({ tabs, value, onChange, label }: TabsProps) {
  return (
    <Base.Root
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className="docket-tabs"
    >
      <Base.List aria-label={label} className="docket-tabs-row">
        {tabs.map((tab) => (
          <Base.Tab key={tab.value} value={tab.value} className="docket-tab">
            {tab.label}
            {tab.count !== undefined && <small>{tab.count}</small>}
          </Base.Tab>
        ))}
      </Base.List>
      {tabs.map((tab) => (
        <Base.Panel key={tab.value} value={tab.value} className="docket-tab-inside" tabIndex={-1}>
          {tab.content}
        </Base.Panel>
      ))}
    </Base.Root>
  );
}
