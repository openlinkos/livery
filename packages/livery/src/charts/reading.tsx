import { Tooltip } from "@base-ui/react/tooltip";
import {
  type ComponentDefinition,
  partAttributes,
  partVariables,
} from "@openlinkos/livery-spec/runtime";
import { useMemo } from "react";
import { beside } from "../foundation/index.ts";

/** What is known about one moment or entry: what the tooltip shows and a screen reader says. */
export interface Reading {
  /** The moment, or the name of the entry. */
  readonly heading: string;
  readonly values: readonly {
    readonly id: string;
    /** Left out where there is only one value to an entry. */
    readonly label?: string | undefined;
    readonly value: string;
    /** The colour of its series. */
    readonly paint?: string | undefined;
    readonly status?: string | undefined;
  }[];
  readonly notes?: readonly {
    readonly id: string;
    readonly label: string;
    readonly status?: string | undefined;
  }[];
}

/** The same as one sentence. */
export function sayReading(
  { heading, values, notes = [] }: Reading,
  message: (key: "reading", values: Readonly<Record<string, string>>) => string,
): string {
  const said = values.map(({ label, value }) =>
    label === undefined ? value : message("reading", { label, value }),
  );
  return [heading, ...said, ...notes.map(({ label }) => label)].join(", ");
}

/**
 * The card with the values at the cursor. It is hidden from assistive technology, because the plot
 * says the same as its value.
 */
export function ReadingTip({
  definition,
  reading,
  place,
  side,
  align,
  onClose,
}: {
  readonly definition: ComponentDefinition;
  readonly reading: Reading | undefined;
  /** The box beside which it stands. Another function when the cursor moves, and only then. */
  readonly place: () => DOMRect;
  readonly side: "right" | "top";
  readonly align: "start" | "center";
  readonly onClose: () => void;
}) {
  // Positioned again whenever this is another object.
  const anchor = useMemo(() => ({ getBoundingClientRect: place }), [place]);
  return (
    <Tooltip.Root
      open={reading !== undefined}
      onOpenChange={(open, { reason }) => {
        if (!open && reason === "escape-key") onClose();
      }}
    >
      <Tooltip.Portal>
        <Tooltip.Positioner
          anchor={anchor}
          side={side}
          align={align}
          sideOffset={12}
          collisionPadding={8}
          collisionAvoidance={{ side: "flip", align: "shift", fallbackAxisSide: "end" }}
          // The pointer stays with the plot, also where the card lies over it.
          style={{ ...beside.style, pointerEvents: "none" }}
        >
          {reading && (
            <Tooltip.Popup {...partAttributes(definition, "tooltip")} aria-hidden="true">
              <div {...partAttributes(definition, "heading")}>{reading.heading}</div>
              {reading.values.map(({ id, label, value, paint, status }) => (
                <div key={id} {...partAttributes(definition, "reading", { status })}>
                  {paint && (
                    <span
                      {...partAttributes(definition, "mark", { status })}
                      style={partVariables(definition, { series: paint })}
                    />
                  )}
                  <span {...partAttributes(definition, "value")}>{value}</span>
                  {label !== undefined && <span>{label}</span>}
                </div>
              ))}
              {reading.notes?.map(({ id, label, status }) => (
                <div key={id} {...partAttributes(definition, "note", { status })}>
                  {label}
                </div>
              ))}
            </Tooltip.Popup>
          )}
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
