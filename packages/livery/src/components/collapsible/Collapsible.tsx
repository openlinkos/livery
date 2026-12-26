"use client";

import { Collapsible as Base } from "@base-ui/react/collapsible";
import {
  type CollapsibleProps,
  collapsible,
  partAttributes,
  rootAttributes,
} from "@openlinkos/livery-spec/runtime";
import { ownHeight, useArrange } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";

export function Collapsible({
  label,
  children,
  open,
  defaultOpen,
  onOpenChange,
  ref,
}: CollapsibleProps) {
  const arrange = useArrange(collapsible);
  return (
    <Base.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => onOpenChange?.(next)}
      render={(props, state) => (
        <div {...props} {...rootAttributes(collapsible, { open: state.open })}>
          {arrange("root", {
            trigger: (
              <Base.Trigger {...partAttributes(collapsible, "trigger")} ref={ref}>
                {arrange("trigger", {
                  mark: (
                    <span {...partAttributes(collapsible, "mark")}>
                      <Icon name="chevron-end" />
                    </span>
                  ),
                  label: <span {...partAttributes(collapsible, "label")}>{label}</span>,
                })}
              </Base.Trigger>
            ),
            content: (
              <Base.Panel
                {...partAttributes(collapsible, "content")}
                style={ownHeight}
                hiddenUntilFound
              >
                {children}
              </Base.Panel>
            ),
          })}
        </div>
      )}
    />
  );
}
