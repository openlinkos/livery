import { Menu as Base } from "@base-ui/react/menu";
import type { LucideIcon } from "lucide-react";
import type { ReactElement } from "react";
import { navigate } from "../lib/navigation";

export type MenuEntry =
  | "line"
  | {
      label: string;
      icon?: LucideIcon;
      note?: string;
      danger?: boolean;
      disabled?: boolean;
      onChoose: () => void;
    }
  | { label: string; icon?: LucideIcon; note?: string; disabled?: boolean; to: string };

export interface MenuProps {
  /** The button that opens it. */
  trigger: ReactElement;
  entries: MenuEntry[];
  align?: "start" | "center" | "end";
}

export function Menu({ trigger, entries, align = "end" }: MenuProps) {
  return (
    <Base.Root>
      <Base.Trigger render={trigger} />
      <Base.Portal>
        <Base.Positioner align={align} sideOffset={4} className="ledger-layer">
          <Base.Popup className="ledger-menu" data-width="content">
            {entries.map((entry, index) =>
              entry === "line" ? (
                // A line has nothing but its place.
                <Base.Separator key={`line-${index}`} className="ledger-menu-line" />
              ) : (
                <Base.Item
                  key={entry.label}
                  className="ledger-menu-item"
                  data-tone={"danger" in entry && entry.danger ? "danger" : undefined}
                  disabled={entry.disabled}
                  onClick={() => ("to" in entry ? navigate(entry.to) : entry.onChoose())}
                >
                  {entry.icon && <entry.icon className="ledger-icon" aria-hidden />}
                  <span>{entry.label}</span>
                  {entry.note && <small>{entry.note}</small>}
                </Base.Item>
              ),
            )}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
