"use client";

import { Progress as BaseProgress } from "@base-ui/react/progress";
import {
  type ProgressProps,
  progress,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useGauge } from "../../charts/gauge.tsx";
import { useMessages } from "../../foundation/index.ts";

export function Progress(props: ProgressProps) {
  const filled = withDefaults(progress, props);
  const { measure, labelPosition, status, ref } = filled;
  const value = filled.value ?? undefined;
  const message = useMessages(progress);
  const { attributes, children } = useGauge(progress, {
    ...filled,
    value,
    instead: message("indeterminate"),
  });
  return (
    <BaseProgress.Root
      {...rootAttributes(progress, {
        measure,
        labelPosition,
        status,
        indeterminate: value === undefined,
      })}
      {...attributes}
      ref={ref}
      value={value ?? null}
    >
      {children}
    </BaseProgress.Root>
  );
}
