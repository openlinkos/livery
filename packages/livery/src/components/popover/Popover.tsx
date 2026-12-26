"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import {
  type PopoverProps,
  partAttributes,
  popover,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useRef } from "react";
import {
  Apart,
  beside,
  firstField,
  keepInside,
  Trigger,
  UnderHeading,
  useArrange,
  useBothRefs,
  useControllable,
} from "../../foundation/index.ts";
import { Hold, useTriggerName } from "../../overlays/index.ts";

export function Popover(props: PopoverProps) {
  const { trigger, title, children, open, defaultOpen, onOpenChange, ref } = withDefaults(
    popover,
    props,
  );
  const arrange = useArrange(popover);
  const [shown, change] = useControllable(open, defaultOpen, onOpenChange);
  const root = useRef<HTMLDivElement>(null);
  const bothRefs = useBothRefs(root, ref);

  const [noteTrigger, triggerId] = useTriggerName();
  return (
    <BasePopover.Root open={shown} onOpenChange={(next) => change(next)}>
      <BasePopover.Trigger
        ref={noteTrigger}
        render={(given) => <Trigger {...given}>{trigger}</Trigger>}
      />
      <BasePopover.Portal>
        <BasePopover.Positioner {...beside}>
          <BasePopover.Popup
            {...rootAttributes(popover, {})}
            {...keepInside}
            {...(!title && { "aria-labelledby": triggerId })}
            ref={bothRefs}
            initialFocus={(by) =>
              (by !== "touch" && root.current && firstField(root.current)) || root.current
            }
          >
            <Hold still={!shown}>
              <Apart>
                {arrange("root", {
                  title: title && (
                    <BasePopover.Title {...partAttributes(popover, "title")}>
                      {title}
                    </BasePopover.Title>
                  ),
                  content: (
                    <div {...partAttributes(popover, "content")}>
                      {title ? <UnderHeading>{children}</UnderHeading> : children}
                    </div>
                  ),
                })}
              </Apart>
            </Hold>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
