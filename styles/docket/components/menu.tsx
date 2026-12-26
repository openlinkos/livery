import { Menu as Base } from "@base-ui/react/menu";
import type { Icon } from "@phosphor-icons/react";
import type { ReactElement } from "react";
import { navigate } from "../lib/route";

export interface MenuAction {
  /** A verb and what it is done to. */
  label: string;
  icon?: Icon;
  /** A key or a fact, at the end of the line. */
  note?: string;
  /** It takes something away. The line then has the plane of a thing that is wrong. */
  danger?: boolean;
  disabled?: boolean;
  /** What happens. Leave it out when there is an address. */
  onChoose?: () => void;
  /** An address that the line goes to. */
  to?: string;
}

export interface MenuProps {
  /** The button that opens it. */
  trigger: ReactElement;
  /** The actions in groups. Groups stand apart by a little room. */
  groups: MenuAction[][];
  /** The side of the button at which the menu begins. */
  align?: "start" | "center" | "end";
}

export function Menu({ trigger, groups, align = "end" }: MenuProps) {
  return (
    <Base.Root>
      <Base.Trigger render={trigger} />
      <Base.Portal>
        <Base.Positioner align={align} sideOffset={8} className="docket-layer">
          <Base.Popup className="docket-menu" data-plane="over">
            {groups
              .filter((group) => group.length > 0)
              .map((group) => (
                <Base.Group key={group[0]?.label} className="docket-menu-group">
                  {group.map((action) => (
                    <Base.Item
                      key={action.label}
                      className="docket-menu-item"
                      data-danger={action.danger || undefined}
                      disabled={action.disabled}
                      onClick={() =>
                        action.to === undefined ? action.onChoose?.() : navigate(action.to)
                      }
                    >
                      {action.icon && (
                        <action.icon weight="fill" className="docket-icon" aria-hidden />
                      )}
                      <span>{action.label}</span>
                      {action.note && <small>{action.note}</small>}
                    </Base.Item>
                  ))}
                </Base.Group>
              ))}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
