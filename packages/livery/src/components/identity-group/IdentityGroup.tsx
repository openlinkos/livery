"use client";

import {
  type IdentityGroupProps,
  identityGroup,
  partAttributes,
  rootAttributes,
} from "@openlinkos/livery-spec/runtime";
import {
  useArrange,
  useLivery,
  useMessages,
  useOrder,
  useTrigger,
} from "../../foundation/index.ts";
import { Identity } from "../identity/Identity.tsx";
import { Tip } from "../tooltip/Tooltip.tsx";

/** As many marks as fit. “+1” would take the room of the one that it leaves out. */
const most = 5;
/** As many names as one can listen to. */
const named = 10;

export function IdentityGroup({ items, count = 0, label, ref }: IdentityGroupProps) {
  const { locale } = useLivery();
  const message = useMessages(identityGroup);

  const total = Math.max(count, items.length);
  if (total === 0) {
    return (
      <span {...rootAttributes(identityGroup, { empty: true })} ref={ref}>
        <Identity kind="nobody" label={message("none")} />
      </span>
    );
  }

  const names = items.slice(0, named).map((entry) => entry.label);
  if (total > names.length) names.push(message("rest", { count: total - names.length }));
  const list = new Intl.ListFormat(locale).format(names);
  const name = label ? message("names", { label, names: list }) : list;
  return (
    <Tip text={name} known={{ named: true, still: true }}>
      <Marks items={items} total={total} name={name} ref={ref} />
    </Tip>
  );
}

function Marks({
  items,
  total,
  name,
  ref,
}: Pick<IdentityGroupProps, "items" | "ref"> & {
  readonly total: number;
  readonly name: string;
}) {
  const { locale } = useLivery();
  const arrange = useArrange(identityGroup);
  const [root, order] = useOrder(items, ref);
  const trigger = useTrigger(root);
  const shown = total > most ? items.slice(0, most - 1) : items;
  const rest = total - shown.length;
  return (
    <span
      {...trigger}
      {...rootAttributes(identityGroup, { empty: false })}
      role="img"
      aria-label={name}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the names are only shown here
      tabIndex={0}
    >
      {arrange("root", {
        entries: shown.map(({ id, label, kind = "person", picture, icon }) => (
          <span {...partAttributes(identityGroup, "entry", { kind })} key={id}>
            <Identity label={label} kind={kind} picture={picture} icon={icon} markOnly />
          </span>
        )),
        rest: rest > 0 && (
          <span {...partAttributes(identityGroup, "rest")}>
            +{new Intl.NumberFormat(locale).format(rest)}
          </span>
        ),
      })}
      {order}
    </span>
  );
}
