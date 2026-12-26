"use client";

import {
  type ButtonProps,
  button,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { Press, useArrange, useOpens } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";

export function Button(props: ButtonProps) {
  const { children, intent, emphasis, icon, disabled, busy, submit, href, onPress, ref } =
    withDefaults(button, props);
  const open = useOpens();
  const arrange = useArrange(button);
  return (
    <Press
      attributes={rootAttributes(button, { intent, emphasis, disabled, busy, open })}
      disabled={disabled}
      busy={busy}
      submit={submit}
      href={href}
      onPress={onPress}
      ref={ref}
    >
      {arrange("root", {
        icon: icon && !busy && (
          <span key={icon} {...partAttributes(button, "icon")}>
            <Icon name={icon} />
          </span>
        ),
        indicator: busy && <span {...partAttributes(button, "indicator")} aria-hidden="true" />,
        label: <span {...partAttributes(button, "label")}>{children}</span>,
      })}
    </Press>
  );
}
