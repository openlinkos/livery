"use client";

import {
  partAttributes,
  rootAttributes,
  type StatusBadgeProps,
  statusBadge,
} from "@openlinkos/livery-spec/runtime";
import { useArrange } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";

export function StatusBadge({ status, label, ref }: StatusBadgeProps) {
  const arrange = useArrange(statusBadge);
  return (
    <span {...rootAttributes(statusBadge, { status })} ref={ref}>
      {arrange("root", {
        mark: (
          <span {...partAttributes(statusBadge, "mark")} aria-hidden="true">
            <Icon name={status} />
          </span>
        ),
        label: <span {...partAttributes(statusBadge, "label")}>{label}</span>,
      })}
    </span>
  );
}
