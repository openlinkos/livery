"use client";

import {
  type IconButtonProps,
  iconButton,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { Press, Rolling, useArrange, useMessages, useOpens } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";
import { Tip } from "../tooltip/Tooltip.tsx";

export function IconButton(props: IconButtonProps) {
  const {
    icon,
    label,
    intent,
    emphasis,
    toggle,
    count = 0,
    disabled,
    busy,
    href,
    onPress,
    ref,
  } = withDefaults(iconButton, props);
  const open = useOpens();
  const arrange = useArrange(iconButton);
  const message = useMessages(iconButton);
  const button = (
    <Press
      attributes={rootAttributes(iconButton, { intent, emphasis, toggle, disabled, busy, open })}
      label={count > 0 ? message("counted", { label, count }) : label}
      pressed={toggle && toggle === "on"}
      disabled={disabled}
      busy={busy}
      href={href}
      onPress={onPress}
      ref={ref}
    >
      {arrange("root", {
        icon: !busy && (
          <span key={icon} {...partAttributes(iconButton, "icon")}>
            <Icon name={icon} />
          </span>
        ),
        indicator: busy && <span {...partAttributes(iconButton, "indicator")} aria-hidden="true" />,
        count: count > 0 && (
          <span {...partAttributes(iconButton, "count")}>
            <Rolling value={count} text={count > 99 ? "99+" : String(count)} />
          </span>
        ),
      })}
    </Press>
  );
  return (
    <Tip text={label} known={{ named: count === 0, still: false }}>
      {button}
    </Tip>
  );
}
