"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import {
  type NavListProps,
  navList,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { type ReactNode, use, useCallback, useId, useState } from "react";
import {
  InAreas,
  ownHeight,
  Rolling,
  useAddress,
  useArrange,
  useBothRefs,
  useLater,
  useLivery,
} from "../../foundation/index.ts";
import { inGroups } from "../../lists/groups.ts";
import { Icon } from "../icon/Icon.tsx";
import { Following } from "./following.ts";
import { nothing, useRoom } from "./room.ts";

type Item = NavListProps["items"][number];

/** What is behind the button of a row. A list with its entries under each other never fetches it. */
const loadMore = () => import("./More.tsx").then((module) => module.More);

export function NavList(props: NavListProps) {
  const { label, items, current, collapsible, ref } = withDefaults(navList, props);
  const arrange = useArrange(navList);
  const { isOpen, setOpen } = useOpenGroups(items, current);
  const place = use(InAreas);
  const isRow = place === "bar";
  const groups = inGroups(items, ({ group }) => group);
  const [row, noRoom] = useRoom(
    isRow,
    groups.flatMap(({ items }) => items),
    current,
  );
  const root = useBothRefs(row, ref);
  const [isLost, setLost] = useState(false);
  const onFailure = useCallback(() => setLost(true), []);
  const More = useLater(loadMore, { isWanted: noRoom.size > 0, isUrgent: true, onFailure });
  // The place of the button is kept until it is there. If it cannot be fetched, the keyboard still
  // leads to what is cut off, and to nothing that is hidden.
  const without = isLost ? nothing : noRoom;
  // A landmark with nothing in it would only be in the way.
  if (items.length === 0) return null;

  const icons = items.some(({ icon }) => icon);
  // The page in the sidebar is the current one. Its area is where it belongs.
  const says = place ? "true" : "page";
  const rest = items.filter(({ id }) => without.has(id));
  return (
    <nav
      {...rootAttributes(navList, { arrangement: isRow ? "row" : "column" })}
      aria-label={label}
      ref={root}
    >
      {arrange("root", {
        lists: groups.map(({ heading, items }) => {
          const entries = items.map((item) => (
            <li key={item.id} data-livery-own="" hidden={without.has(item.id)}>
              <Entry item={item} icons={icons} says={item.id === current ? says : undefined} />
            </li>
          ));
          const key = heading ?? `:${items[0]?.id}`;
          const hidden = items.every(({ id }) => without.has(id));
          if (heading === undefined) {
            return (
              <ul key={key} {...partAttributes(navList, "list")} hidden={hidden}>
                {entries}
              </ul>
            );
          }
          if (isRow) {
            return (
              <div key={key} {...partAttributes(navList, "group")} hidden={hidden}>
                {arrange("group", {
                  list: (
                    <ul {...partAttributes(navList, "list")} aria-label={heading}>
                      {entries}
                    </ul>
                  ),
                })}
              </div>
            );
          }
          return collapsible ? (
            <CollapsibleGroup
              key={key}
              name={heading}
              open={isOpen(heading)}
              onOpenChange={(open) => setOpen(heading, open)}
            >
              {entries}
            </CollapsibleGroup>
          ) : (
            <Group key={key} name={heading}>
              {entries}
            </Group>
          );
        }),
        more: More && rest.length > 0 && (
          <div {...partAttributes(navList, "more")}>
            <More items={rest} />
          </div>
        ),
      })}
    </nav>
  );
}

/** Begins with the group of the current entry and adds the group of every one that becomes it. */
function useOpenGroups(items: readonly Item[], current: string | undefined) {
  const group = items.find(({ id }) => id === current)?.group;
  const [open, setOpen] = useState<readonly string[]>(group ? [group] : []);
  const [before, setBefore] = useState(group);
  if (group !== before) {
    setBefore(group);
    if (group && !open.includes(group)) setOpen([...open, group]);
  }
  return {
    isOpen: (name: string) => open.includes(name),
    setOpen: (name: string, next: boolean) => {
      const others = open.filter((one) => one !== name);
      setOpen(next ? [...others, name] : others);
    },
  };
}

interface GroupProps {
  readonly name: string;
  readonly children: ReactNode;
}

function Group({ name, children }: GroupProps) {
  const arrange = useArrange(navList);
  const heading = useId();
  return (
    <div {...partAttributes(navList, "group")}>
      {arrange("group", {
        heading: (
          <div {...partAttributes(navList, "heading")} id={heading}>
            {name}
          </div>
        ),
        list: (
          <ul {...partAttributes(navList, "list")} aria-labelledby={heading}>
            {children}
          </ul>
        ),
      })}
    </div>
  );
}

function CollapsibleGroup({
  name,
  open,
  onOpenChange,
  children,
}: GroupProps & {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const arrange = useArrange(navList);
  const heading = useId();
  return (
    <Collapsible.Root
      {...partAttributes(navList, "group", { open })}
      open={open}
      onOpenChange={onOpenChange}
    >
      {arrange("group", {
        heading: (
          <div {...partAttributes(navList, "heading")} id={heading}>
            <Collapsible.Trigger {...partAttributes(navList, "toggle")}>
              {arrange("toggle", {
                name,
                mark: (
                  <span {...partAttributes(navList, "mark")}>
                    <Icon name="chevron-end" />
                  </span>
                ),
              })}
            </Collapsible.Trigger>
          </div>
        ),
        list: (
          <Collapsible.Panel
            render={<ul aria-labelledby={heading} />}
            {...partAttributes(navList, "list")}
            style={ownHeight}
          >
            {children}
          </Collapsible.Panel>
        ),
      })}
    </Collapsible.Root>
  );
}

function Entry({
  item: { label, href, icon, count },
  icons,
  says,
}: {
  readonly item: Item;
  readonly icons: boolean;
  /** What it is to assistive technology when it is the current one. */
  readonly says: "page" | "true" | undefined;
}) {
  const arrange = useArrange(navList);
  const { locale } = useLivery();
  return (
    <a
      {...useAddress(href, { onPress: use(Following) })}
      {...partAttributes(navList, "entry", { current: says !== undefined })}
      aria-current={says}
    >
      {arrange("entry", {
        icon: icons && (
          <span {...partAttributes(navList, "icon")}>{icon && <Icon name={icon} />}</span>
        ),
        label: <span {...partAttributes(navList, "label")}>{label}</span>,
        // The space keeps the count apart from the last word when it is read.
        count: count !== undefined && count !== 0 && (
          <span {...partAttributes(navList, "count")}>
            {" "}
            <Rolling value={count} text={new Intl.NumberFormat(locale).format(count)} />
          </span>
        ),
      })}
    </a>
  );
}
