"use client";

import { Meter as BaseMeter } from "@base-ui/react/meter";
import {
  type MeterProps,
  meter,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useGauge } from "../../charts/gauge.tsx";
import { useMessages } from "../../foundation/index.ts";

export function Meter(props: MeterProps) {
  const filled = withDefaults(meter, props);
  const { measure, labelPosition, status, busy, stale, ref } = filled;
  const value = filled.value ?? undefined;
  const message = useMessages(meter);
  const { attributes, children } = useGauge(meter, {
    ...filled,
    value,
    instead: busy ? undefined : message("none"),
    remark: value === undefined ? (busy ? message("loading") : "") : stale ? message("stale") : "",
  });
  return (
    <BaseMeter.Root
      {...rootAttributes(meter, {
        measure,
        labelPosition,
        status,
        busy,
        stale,
        empty: value === undefined && !busy,
      })}
      {...attributes}
      ref={ref}
      // The role has no way to say that there is no value. The text says it.
      value={value ?? 0}
      aria-busy={busy || undefined}
    >
      {children}
    </BaseMeter.Root>
  );
}
