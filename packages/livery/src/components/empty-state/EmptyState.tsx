"use client";

import {
  type EmptyStateProps,
  emptyState,
  type IconName,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useArrange, useIsTitle, useMessages } from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";
import { Icon } from "../icon/Icon.tsx";

const icons = {
  "nothing-yet": "neutral",
  "no-match": "search",
  "no-access": "lock",
  "not-found": "help",
  failed: "danger",
} as const satisfies Record<EmptyStateProps["reason"], IconName>;

export function EmptyState(props: EmptyStateProps) {
  const { reason, title, description, icon, actions, onRetry, busy, ref } = withDefaults(
    emptyState,
    props,
  );
  const message = useMessages(emptyState);
  const arrange = useArrange(emptyState);
  const alone = useIsTitle();
  const Title = alone ? "h1" : "div";
  // It goes when the content comes, often because its own button was pressed.
  return (
    <div
      {...rootAttributes(emptyState, { reason, busy, alone })}
      ref={ref}
      role={reason === "failed" ? "alert" : "status"}
    >
      {arrange("root", {
        mark: (
          <span {...partAttributes(emptyState, "mark")}>
            <Icon name={icon ?? icons[reason]} />
          </span>
        ),
        title: <Title {...partAttributes(emptyState, "title")}>{title}</Title>,
        description: description && (
          <div {...partAttributes(emptyState, "description")}>{description}</div>
        ),
        actions: (actions || onRetry) && (
          <div {...partAttributes(emptyState, "actions")}>
            {onRetry && (
              <Button busy={busy} onPress={() => onRetry()}>
                {message("retry")}
              </Button>
            )}
            {actions}
          </div>
        ),
      })}
    </div>
  );
}
