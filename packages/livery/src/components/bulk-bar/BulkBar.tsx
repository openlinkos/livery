"use client";

import { Toolbar } from "@base-ui/react/toolbar";
import {
  type BulkBarProps,
  bulkBar,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import type { ReactElement } from "react";
import { HiddenText, Rolling, Trigger, useArrange, useMessages } from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";
import { useFocusOrigin } from "./focus-origin.ts";

export function BulkBar(props: BulkBarProps) {
  const { count, total, items, onSelectAll, onClear, ref } = withDefaults(bulkBar, props);
  const message = useMessages(bulkBar);
  const arrange = useArrange(bulkBar);
  const empty = count === 0;
  const origin = useFocusOrigin(!empty);

  return (
    <div {...rootAttributes(bulkBar, { empty })} ref={ref} {...origin}>
      {arrange("root", {
        count: (
          <div {...partAttributes(bulkBar, "count")} role="status">
            {empty ? (
              <HiddenText>{message("none")}</HiddenText>
            ) : (
              <Rolling value={count} text={message(count === total ? "all" : "count", { count })} />
            )}
          </div>
        ),
        tools: !empty && (
          <Toolbar.Root {...partAttributes(bulkBar, "tools")} aria-label={message("label")}>
            {arrange("tools", {
              selectAll: onSelectAll && total !== undefined && count < total && (
                <Tool>
                  <Button emphasis="quiet" intent="primary" onPress={onSelectAll}>
                    {message("selectAll", { total })}
                  </Button>
                </Tool>
              ),
              clear: onClear && (
                <Tool>
                  <Button emphasis="quiet" onPress={onClear}>
                    {message("clear")}
                  </Button>
                </Tool>
              ),
              actions: items.length > 0 && (
                <div {...partAttributes(bulkBar, "actions")}>
                  {items.map(({ id, label, icon, intent = "neutral", ...item }) => (
                    <span key={id} {...partAttributes(bulkBar, "action", { intent })}>
                      <Tool disabled={item.disabled}>
                        <Button
                          intent={intent}
                          icon={icon}
                          disabled={item.disabled}
                          busy={item.busy}
                          onPress={item.onPress}
                        >
                          {label}
                        </Button>
                      </Tool>
                    </span>
                  ))}
                </div>
              ),
            })}
          </Toolbar.Root>
        ),
      })}
    </div>
  );
}

interface ToolProps {
  readonly disabled?: boolean | undefined;
  readonly children: ReactElement;
}

/** Puts a button on the way of the arrow keys. */
const Tool = ({ disabled = false, children }: ToolProps) => (
  <Toolbar.Button
    disabled={disabled}
    focusableWhenDisabled={false}
    render={(props) => <Trigger {...props}>{children}</Trigger>}
  />
);
