"use client";

import { Tabs as Base } from "@base-ui/react/tabs";
import {
  partAttributes,
  rootAttributes,
  type TabsProps,
  tabs,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useRef } from "react";
import {
  Rolling,
  report,
  useAddress,
  useArrange,
  useControllable,
  useHoldsStop,
  useLivery,
} from "../../foundation/index.ts";

type Item = TabsProps["items"][number];

export function Tabs<const Id extends string, const Value extends string = Id>(
  given: TabsProps<Id, Value>,
) {
  const props = given as unknown as TabsProps;
  const { items } = props;
  const addresses = items.filter(({ href }) => href !== undefined).length;
  if (addresses > 0 && addresses < items.length) {
    report("Tabs have an `href` in some entries only. Give one to every entry or to none.");
  }
  // The parts and their looks are the same. What a person can do with them is not.
  return addresses > 0 && addresses === items.length ? <Pages {...props} /> : <Views {...props} />;
}

/** One place in which one view after the other is shown: a list of tabs. */
function Views(props: TabsProps) {
  const { label, items, value, defaultValue, onValueChange, ref } = withDefaults(tabs, props);
  const arrange = useArrange(tabs);
  const [chosen, choose] = useControllable<string | undefined>(value, defaultValue, (next) => {
    if (next !== undefined) onValueChange?.(next);
  });
  // Something is always shown, also when the view that was shown is no longer among them.
  const shown = items.find(({ id }) => id === chosen) ?? items[0];
  return (
    <Base.Root
      {...rootAttributes(tabs, {})}
      value={shown?.id ?? null}
      onValueChange={(next: string, { event }) => {
        // A press gives the focus first and is a click after that. Only one of them counts.
        const byPress = event.type.startsWith("focus") && !isFocusVisible(event.target);
        if (!byPress) choose(next);
      }}
      ref={ref}
    >
      {arrange("root", {
        list: (
          <Base.List {...partAttributes(tabs, "list")} activateOnFocus aria-label={label}>
            {items.map((item) => (
              <Base.Tab
                key={item.id}
                {...partAttributes(tabs, "entry", { current: item === shown })}
                value={item.id}
              >
                <Words item={item} />
              </Base.Tab>
            ))}
          </Base.List>
        ),
        panel: shown && <Panel key={shown.id} item={shown} />,
      })}
    </Base.Root>
  );
}

/** A stop for the keyboard only when nothing in it is one. */
function Panel({ item }: { readonly item: Item }) {
  const root = useRef<HTMLDivElement>(null);
  const holdsStop = useHoldsStop(root);
  return (
    <Base.Panel
      ref={root}
      {...partAttributes(tabs, "panel")}
      value={item.id}
      tabIndex={holdsStop ? -1 : 0}
    >
      {item.children}
    </Base.Panel>
  );
}

const isFocusVisible = (target: EventTarget | null) =>
  target instanceof Element && target.matches(":focus-visible");

/** Pages of one object, each with an address: links, of which one is the current page. */
function Pages(props: TabsProps) {
  const { label, items, value, defaultValue, ref } = withDefaults(tabs, props);
  const arrange = useArrange(tabs);
  const current = value ?? defaultValue;
  return (
    <div {...rootAttributes(tabs, {})} ref={ref}>
      {arrange("root", {
        list: (
          <nav aria-label={label}>
            <ul {...partAttributes(tabs, "list")}>
              {items.map((item) => (
                <li key={item.id} data-livery-own="">
                  <PageLink item={item} current={item.id === current} />
                </li>
              ))}
            </ul>
          </nav>
        ),
      })}
    </div>
  );
}

function PageLink({ item, current }: { readonly item: Item; readonly current: boolean }) {
  return (
    <a
      {...useAddress(item.href ?? "")}
      {...partAttributes(tabs, "entry", { current })}
      aria-current={current ? "page" : undefined}
    >
      <Words item={item} />
    </a>
  );
}

function Words({ item: { label, count } }: { readonly item: Item }) {
  const arrange = useArrange(tabs);
  const { locale } = useLivery();
  return arrange("entry", {
    label: <span {...partAttributes(tabs, "label")}>{label}</span>,
    // The space keeps the count apart from the last word when it is read.
    count: count !== undefined && (
      <span {...partAttributes(tabs, "count")}>
        {" "}
        <Rolling value={count} text={new Intl.NumberFormat(locale).format(count)} />
      </span>
    ),
  });
}
