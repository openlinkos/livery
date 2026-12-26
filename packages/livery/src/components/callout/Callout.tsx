"use client";

import {
  type CalloutProps,
  callout,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useArrange, useMessages } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";

export function Callout(props: CalloutProps) {
  const { status, title, children, actions, onRemove, ref } = withDefaults(callout, props);
  const message = useMessages(callout);
  const arrange = useArrange(callout);
  return (
    <div
      {...rootAttributes(callout, { status })}
      ref={ref}
      // Both are read when they come while the page is there. Only a failure interrupts.
      role={status === "danger" ? "alert" : "status"}
    >
      {arrange("root", {
        mark: (
          <span {...partAttributes(callout, "mark")}>
            <Icon name={status} label={message(status)} />
          </span>
        ),
        title: title && <div {...partAttributes(callout, "title")}>{title}</div>,
        content: <div {...partAttributes(callout, "content")}>{children}</div>,
        actions: actions && <div {...partAttributes(callout, "actions")}>{actions}</div>,
        close: onRemove && (
          <div {...partAttributes(callout, "close")}>
            <IconButton icon="close" label={message("close")} onPress={() => onRemove()} />
          </div>
        ),
      })}
    </div>
  );
}
