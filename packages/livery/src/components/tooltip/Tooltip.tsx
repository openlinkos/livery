"use client";

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import {
  partAttributes,
  rootAttributes,
  type TooltipProps,
  tooltip,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import {
  type ComponentProps,
  type PointerEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { beside, Trigger, useArrange, useBothRefs } from "../../foundation/index.ts";

export function Tooltip(props: TooltipProps) {
  return <Tip {...withDefaults(tooltip, props)} />;
}

interface TipProps extends TooltipProps {
  /**
   * What a component knows of the element that it explains. Without it that is seen only once the
   * element is there, and everything is drawn a second time.
   */
  readonly known?: { readonly named: boolean; readonly still: boolean };
}

/** The `Tooltip`, as other components use it. */
export function Tip({ children, text, ref, known }: TipProps) {
  const arrange = useArrange(tooltip);
  const id = useId();
  const explained = useRef<HTMLElement>(null);
  const bothRefs = useBothRefs(explained, ref);

  // A button or link takes the tip itself. Around anything else goes an element that can. Whether
  // something is a button is seen only once it is there, because it can be inside a component.
  const words = typeof children === "string" || typeof children === "number";
  const [foreign, setForeign] = useState(false);
  const [named, setNamed] = useState(known?.named ?? false);
  const [still, setStill] = useState(known?.still ?? false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another element is there then
  useLayoutEffect(() => {
    const element = explained.current;
    if (element === null) {
      setForeign(true);
      return;
    }
    // An `IconButton` is already called what its tip says. It is not read twice.
    setNamed(element.getAttribute("aria-label") === text);
    setStill(!element.matches("a, button"));
  }, [text, foreign]);

  // Tooltips stay away from a finger, which cannot point without pressing. Where a press does
  // nothing else, it shows the tip.
  const [open, setOpen] = useState(false);
  const tap = ({ pointerType }: PointerEvent) => {
    if (pointerType === "touch") setOpen(!open);
  };

  const target = (given: ComponentProps<"button">) => {
    const { ref: _, type, ...attributes } = given;
    const described = named ? undefined : id;
    if (!(words || foreign)) {
      return (
        <Trigger {...given} aria-describedby={described}>
          {children}
        </Trigger>
      );
    }
    return (
      <span
        {...(attributes as ComponentProps<"span">)}
        {...partAttributes(tooltip, "target")}
        ref={given.ref as React.Ref<HTMLElement>}
        aria-describedby={described}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard has to reach the explanation
        tabIndex={0}
      >
        {children}
      </span>
    );
  };
  return (
    // Base UI looks for the element once, so it starts again when there is another one.
    <BaseTooltip.Root key={String(foreign)} open={open} onOpenChange={setOpen}>
      <BaseTooltip.Trigger
        ref={bothRefs as React.Ref<HTMLButtonElement>}
        closeOnClick={!still}
        onPointerUp={still ? tap : undefined}
        render={target}
      />
      {/* It is read with what it explains, whether the tip is there or not. It may be a moment, which
          a server can write in other words. */}
      {!named && (
        <span hidden id={id} suppressHydrationWarning>
          {text}
        </span>
      )}
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner {...beside} align="center">
          <BaseTooltip.Popup {...rootAttributes(tooltip, {})} role="tooltip">
            {arrange("root", { text })}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
