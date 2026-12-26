"use client";

import {
  type FactListProps,
  factList,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useArrange, useMessages, useOrder } from "../../foundation/index.ts";
import { Skeleton } from "../skeleton/Skeleton.tsx";

export function FactList(props: FactListProps) {
  const { items, busy, ref } = withDefaults(factList, props);
  const message = useMessages(factList);
  const arrange = useArrange(factList);
  const [list, order] = useOrder(items, ref);
  return (
    <dl {...rootAttributes(factList, { busy })} aria-busy={busy || undefined} ref={list}>
      {items.map(({ id, label, value }) => {
        const missing = value === undefined || value === null || value === "" || value === false;
        return (
          <div {...partAttributes(factList, "fact")} key={id}>
            {arrange("fact", {
              label: <dt {...partAttributes(factList, "label")}>{label}</dt>,
              value: (
                <dd {...partAttributes(factList, "value", { empty: missing && !busy })}>
                  {missing && busy && (
                    // The list says once that it is being loaded, not each value for itself.
                    <div aria-hidden="true">
                      <Skeleton shape="text" count={1} />
                    </div>
                  )}
                  {missing && !busy && message("none")}
                  {!missing && value}
                </dd>
              ),
            })}
          </div>
        );
      })}
      {order}
    </dl>
  );
}
