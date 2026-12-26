"use client";

import {
  partAttributes,
  partSelector,
  partVariables,
  rootAttributes,
  type TreeProps,
  tree,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import {
  createContext,
  type FocusEvent,
  Fragment,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type ReactNode,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  controlsIn,
  hasContent,
  isOfInputMethod,
  Rolling,
  report,
  stillThere,
  useArrange,
  useBothRefs,
  useControllable,
  useLivery,
  useMessages,
  useOneStop,
  useOrder,
} from "../../foundation/index.ts";
import { Nothing } from "../../lists/nothing.tsx";
import { Box } from "../checkbox/Mark.tsx";
import { Icon } from "../icon/Icon.tsx";
import { Skeleton } from "../skeleton/Skeleton.tsx";
import { StatusBadge } from "../status-badge/StatusBadge.tsx";
import {
  above,
  choiceOf,
  type Entry,
  find,
  forestOf,
  leavesOf,
  type Row,
  rowsOf,
  type Share,
} from "./forest.ts";
import { useNear, useWatch, type Watch } from "./near.ts";

/** So many entries are drawn whole at once. Others only have their name until they are near. */
const atOnce = 60;

/** After this long without a key, the next letter starts a new word. */
const pause = 700;

const entrySelector = partSelector(tree, "entry");
const toggleSelector = partSelector(tree, "toggle");
const pickerSelector = partSelector(tree, "picker");
const actionsSelector = partSelector(tree, "actions");
const entriesIn = (root: Element) => stillThere(root.querySelectorAll<HTMLElement>(entrySelector));

export function Tree<const Id extends string, const Value extends string = Id>(
  given: TreeProps<Id, Value>,
) {
  const props = given as unknown as TreeProps;
  const { label, items, value, defaultValue, onValueChange, busy, empty, ref, ...branches } =
    withDefaults(tree, props);
  const { openItems, defaultOpenItems, onOpenItemsChange } = branches;
  const { selectable, selected, defaultSelected, onSelectedChange, itemActions } = branches;
  const { locale } = useLivery();
  const message = useMessages(tree);
  const id = useId();

  const forest = useMemo(() => forestOf(items), [items]);
  const [picked, setPicked] = useControllable<string | null>(value, defaultValue ?? null, (id) => {
    if (id !== null) onValueChange?.(id);
  });
  // Until a person does something, what leads to the picked entry is open, also when it comes late.
  const [kept, setKept] = useState(defaultOpenItems);
  const open = openItems ?? kept ?? above(forest, picked);
  const rows = rowsOf(forest, new Set(open));
  const root = useRef<HTMLDivElement>(null);
  const [list, order] = useOrder(rows.map(({ entry }) => entry.id).join(), useBothRefs(root, ref));
  const depth = rows.reduce((most, { level }) => Math.max(most, level - 1), 1);

  const turn = (ids: readonly string[], to: boolean) => {
    const rest = open.filter((one) => !ids.includes(one));
    const next = to ? [...rest, ...ids] : rest;
    setKept(next);
    onOpenItemsChange?.(next);
  };

  const [chosen, setChosen] = useControllable(selected, defaultSelected ?? [], onSelectedChange);
  const choice = useMemo(() => choiceOf(forest, chosen), [forest, chosen]);
  const lastChosen = useRef<string>(undefined);
  /** Chooses entries with all that is in them, or ends that when it is so already. */
  const tick = (ids: readonly string[], by: readonly string[] = ids) => {
    const available = (id: string) =>
      leavesOf(forest, id).filter((one) => !forest.byId.get(one)?.disabled);
    const span = new Set(ids.flatMap(available));
    // What was pressed decides for all that is between it and the last one.
    const isMore = by.flatMap(available).some((id) => !choice.ids.has(id));
    const rest = [...choice.ids].filter((id) => !span.has(id));
    if (span.size > 0) setChosen(isMore ? [...rest, ...span] : rest);
  };
  const choose = ({ entry, open: isOpen, empty }: Row, range: boolean) => {
    if (entry.disabled) return;
    const at = rows.findIndex((row) => row.entry.id === entry.id);
    const from = range ? rows.findIndex((row) => row.entry.id === lastChosen.current) : at;
    const between = rows.slice(Math.min(from, at), Math.max(from, at) + 1);
    lastChosen.current = entry.id;
    if (from < 0 || from === at) return tick([entry.id]);
    // An open entry stands for nothing itself there: what is in it follows, or does not.
    const others = between.filter((row) => !row.open || row.empty).map((row) => row.entry.id);
    tick(isOpen && !empty ? [...others, entry.id] : others, [entry.id]);
  };

  const press = (row: Row, range: boolean) => {
    const { entry, container, open: isOpen } = row;
    if (selectable) return container ? turn([entry.id], !isOpen) : choose(row, range);
    const again = entry.id === picked || entry.disabled;
    if (container && (again || !isOpen)) turn([entry.id], !isOpen);
    if (again) return;
    // Another entry leads to another place, but what is open stays open.
    if (!container || isOpen) setKept(open);
    setPicked(entry.id);
  };

  const [focused, setFocused] = useState<string | null>(null);
  const isShown = (one: string | null) => rows.some(({ entry }) => entry.id === one);
  const stop = [focused, picked, ...above(forest, picked), rows[0]?.entry.id ?? null].find(isShown);
  const { onFocus, onBlur } = useKeptFocus(rows, forest);
  const { cameIn, leave, onFocusCapture } = useOneStop(root);

  const watch = useWatch();

  const typed = useRef({ text: "", at: 0 });
  const keyOf = ({ key, currentTarget }: KeyboardEvent<HTMLElement>) => {
    const mirrored = getComputedStyle(currentTarget).direction === "rtl";
    return { ArrowLeft: mirrored ? "in" : "out", ArrowRight: mirrored ? "out" : "in" }[key] ?? key;
  };
  /**
   * Tab, and the arrows on what can be done with an entry. Before a button sees them: one with a menu
   * would open it at an arrow.
   */
  const onKeyDownCapture = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    const entry = target.closest<HTMLElement>(entrySelector);
    // What a menu holds is in here for React, and nowhere in the tree.
    if (!entry || !event.currentTarget.contains(entry) || isOfInputMethod(event)) return;
    const actions = controlsIn(entry);
    const at = actions.indexOf(target);
    const go = (to: HTMLElement | undefined) => {
      event.preventDefault();
      event.stopPropagation();
      to?.focus();
    };
    if (event.key === "Tab") {
      const next = event.shiftKey ? (actions[at - 1] ?? (at === 0 && entry)) : actions[at + 1];
      if (next) go(next);
      else leave(event.shiftKey);
      return;
    }
    if (at < 0 || event.ctrlKey || event.metaKey || event.altKey) return;
    const elements = entriesIn(event.currentTarget);
    const key = keyOf(event);
    if (key === "in") go(actions[at + 1]);
    if (key === "out") go(actions[at - 1] ?? entry);
    if (key === "ArrowDown") go(elements[elements.indexOf(entry) + 1]);
    if (key === "ArrowUp") go(elements[elements.indexOf(entry) - 1]);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || isOfInputMethod(event)) return;
    const elements = entriesIn(event.currentTarget);
    const index = elements.indexOf(event.target as HTMLElement);
    const row = rows[index];
    if (!row) return;
    if (event.ctrlKey || event.metaKey) {
      if (!selectable || event.key.toLowerCase() !== "a") return;
      event.preventDefault();
      return tick((forest.inside.get(undefined) ?? []).map(({ id }) => id));
    }
    const { entry, level, container, open: isOpen } = row;
    const go = (to: number) => elements[to]?.focus();
    const typing = typed.current.text !== "" && event.timeStamp - typed.current.at < pause;
    const pressed = keyOf(event);
    const key = pressed === " " && !typing ? (selectable ? "choose" : "Enter") : pressed;
    switch (key) {
      case "ArrowDown":
        go(index + 1);
        break;
      case "ArrowUp":
        go(index - 1);
        break;
      case "Home":
        go(0);
        break;
      case "End":
        go(rows.length - 1);
        break;
      case "in":
        if (container && !isOpen) turn([entry.id], true);
        else if (isOpen && !row.empty) go(index + 1);
        break;
      case "out":
        if (isOpen) turn([entry.id], false);
        else go(rows.slice(0, index).findLastIndex((one) => one.level < level));
        break;
      case "Enter":
        press(row, event.shiftKey);
        break;
      case "choose":
        // A key that is held down comes again and again.
        if (!event.repeat) choose(row, event.shiftKey);
        break;
      case "*": {
        const siblings = forest.inside.get(parentOf(row)) ?? [];
        const closed = siblings.filter(
          (one) => (one.container || forest.inside.has(one.id)) && !open.includes(one.id),
        );
        if (closed.length > 0)
          turn(
            closed.map((one) => one.id),
            true,
          );
        break;
      }
      default: {
        if ([...key].length !== 1) return;
        typed.current = {
          text: typing ? typed.current.text + key : key,
          at: event.timeStamp,
        };
        go(find(rows, index, typed.current.text, locale));
      }
    }
    event.preventDefault();
  };
  const parentOf = ({ entry }: Row) =>
    entry.parent !== undefined && forest.byId.has(entry.parent) ? entry.parent : undefined;

  const onClick = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as Element;
    const element = target.closest<HTMLElement>(entrySelector);
    const row = element && rows[entriesIn(event.currentTarget).indexOf(element)];
    if (!row || target.closest(actionsSelector)) return;
    if (target.closest(toggleSelector)) turn([row.entry.id], !row.open);
    else if (target.closest(pickerSelector)) choose(row, event.shiftKey);
    else press(row, event.shiftKey);
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it has one of two roles
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: both can have a name
    <div
      {...rootAttributes(tree, { busy })}
      style={partVariables(tree, { depth })}
      // A tree without entries is none.
      role={rows.length > 0 ? "tree" : "group"}
      aria-label={label}
      aria-busy={busy || undefined}
      aria-multiselectable={(selectable && rows.length > 0) || undefined}
      onClick={onClick}
      onKeyDownCapture={onKeyDownCapture}
      onKeyDown={onKeyDown}
      onFocusCapture={onFocusCapture}
      onFocus={(event) => {
        const { currentTarget, target } = event;
        if (!currentTarget.contains(target)) return;
        const place = entriesIn(currentTarget).find(({ tabIndex }) => tabIndex === 0);
        // Tab comes from below to what can be done with the last entry.
        if (cameIn(event) && place && target !== place) return place.focus();
        setFocused(rows[onFocus(event)]?.entry.id ?? null);
      }}
      onBlur={(event) => {
        if (onBlur(event)) setFocused(null);
      }}
      ref={list}
    >
      <ActionsOf value={itemActions}>
        {rows.map((row, index) => {
          const emptyId =
            row.empty && !row.entry.busy ? `${id}${row.entry.id.replace(/\s/g, "_")}` : "";
          return (
            <Fragment key={row.entry.id}>
              <TreeEntry
                {...row}
                selected={row.entry.id === picked}
                selectable={selectable}
                share={selectable ? choice.shares.get(row.entry.id) : undefined}
                hasActions={itemActions !== undefined}
                stop={row.entry.id === stop}
                atOnce={index < atOnce}
                watch={watch}
                describedBy={emptyId || undefined}
              />
              {emptyId && (
                <div {...partAttributes(tree, "empty")} id={emptyId}>
                  <Guides count={row.level} />
                  {message("nothing")}
                </div>
              )}
              {row.empty && row.entry.busy && (
                // The entry above says it with `aria-busy`. Only entries may be read in a tree.
                <div {...partAttributes(tree, "loading")} aria-hidden="true">
                  <Guides count={row.level} />
                  <Skeleton shape="text" count={1} />
                </div>
              )}
            </Fragment>
          );
        })}
      </ActionsOf>
      {items.length === 0 && busy && <Skeleton shape="rows" count={3} label={label} />}
      {items.length === 0 && !busy && <Nothing words={message("nothing")}>{empty}</Nothing>}
      {order}
    </div>
  );
}

const ActionsOf = createContext<((item: Entry) => ReactNode) | undefined>(undefined);

/**
 * What can be done with an entry. A project writes the function in place, so it is another one at
 * every render of the page: only this is drawn again then, and not the entry around it.
 */
function Actions({ entry }: { readonly entry: Entry }) {
  const actions = useContext(ActionsOf)?.(entry);
  return hasContent(actions) && <span {...partAttributes(tree, "actions")}>{actions}</span>;
}

/**
 * Only what changes is drawn again, so that the arrows stay fast in a tree with many entries. One
 * that is far from the view has its name alone, for the browser to find, and all that it says.
 */
const TreeEntry = memo(function TreeEntry({
  entry,
  level,
  position,
  size,
  container,
  open,
  selected,
  selectable,
  share,
  hasActions,
  stop,
  atOnce,
  watch,
  describedBy,
}: Omit<Row, "empty"> & {
  readonly selected: boolean;
  readonly selectable: boolean;
  /** How much of what it stands for is chosen. */
  readonly share: Share | undefined;
  readonly hasActions: boolean;
  readonly stop: boolean;
  readonly atOnce: boolean;
  readonly watch: Watch;
  readonly describedBy: string | undefined;
}) {
  const { label, icon, count, status, statusLabel, disabled = false, busy = false } = entry;
  const { locale } = useLivery();
  const arrange = useArrange(tree);
  const number = count !== undefined && new Intl.NumberFormat(locale).format(count);
  if (status && !statusLabel) report("An entry of a Tree has a `status` without a `statusLabel`.");
  const isChecked = share === "all";
  const place = useRef<HTMLDivElement>(null);
  const isNear = useNear(place, watch, atOnce);
  return (
    <div
      {...partAttributes(tree, "entry", { status, open, selected, disabled })}
      role="treeitem"
      // Otherwise its name would go on with those of the buttons in it, or lack what is not drawn.
      aria-label={
        hasActions || !isNear ? [label, statusLabel, number].filter(Boolean).join(" ") : undefined
      }
      aria-level={level}
      aria-posinset={position}
      aria-setsize={size}
      aria-expanded={container ? open : undefined}
      aria-selected={disabled || selectable ? undefined : selected}
      aria-current={(selectable && selected) || undefined}
      aria-checked={selectable ? (share === "some" ? "mixed" : isChecked) : undefined}
      aria-disabled={disabled || undefined}
      aria-busy={(busy && open) || undefined}
      aria-describedby={describedBy}
      tabIndex={stop ? 0 : -1}
      ref={place}
    >
      <Guides count={level - 1} />
      {arrange("entry", {
        toggle: isNear && container && (
          <span {...partAttributes(tree, "toggle")} aria-hidden="true">
            <Icon name={open ? "chevron-down" : "chevron-end"} />
          </span>
        ),
        picker: isNear && selectable && (
          <span
            {...partAttributes(tree, "picker", { checked: isChecked, mixed: share === "some" })}
            aria-hidden="true"
          >
            <Box checked={isChecked} mixed={share === "some"} disabled={disabled} />
          </span>
        ),
        icon: isNear && icon && (
          <span {...partAttributes(tree, "icon")}>
            <Icon name={icon} />
          </span>
        ),
        label: <span {...partAttributes(tree, "label")}>{label}</span>,
        // The words are apart in the document as well: for a copy, and for a voice that names them.
        badge: isNear && statusLabel && (
          <>
            {" "}
            <span {...partAttributes(tree, "badge")}>
              <StatusBadge status={status ?? "neutral"} label={statusLabel} />
            </span>
          </>
        ),
        count: isNear && count !== undefined && number && (
          <>
            {" "}
            <span {...partAttributes(tree, "count")}>
              <Rolling value={count} text={number} />
            </span>
          </>
        ),
        actions: isNear && hasActions && <Actions entry={entry} />,
      })}
    </div>
  );
});

function Guides({ count }: { readonly count: number }) {
  return Array.from({ length: count }, (_, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: they are all the same
    <span key={index} {...partAttributes(tree, "guide")} aria-hidden="true" />
  ));
}

/**
 * When the entry with the focus is gone, the focus would go with it. It goes to the entry whose
 * branch was closed over it, or, when it was deleted, to the one that took its place.
 */
function useKeptFocus(rows: readonly Row[], forest: ReturnType<typeof forestOf>) {
  const last = useRef<{
    readonly root: HTMLElement;
    readonly element: Element;
    readonly id: string;
    readonly index: number;
    /** Itself, and what contains it. */
    readonly ways: readonly string[];
  } | null>(null);

  useLayoutEffect(() => {
    const was = last.current;
    if (!was || was.element.isConnected) return;
    last.current = null;
    const active = document.activeElement;
    if (active !== null && active !== document.body) return;
    const closed = forest.byId.has(was.id);
    const place = closed
      ? rows.findIndex(({ entry }) => entry.id === was.ways.find((one) => shows(rows, one)))
      : Math.min(was.index, rows.length - 1);
    entriesIn(was.root)[place]?.focus();
  });

  return {
    /** Gives the index of the entry that got the focus. */
    onFocus({ currentTarget: root, target }: FocusEvent<HTMLElement>): number {
      const index = entriesIn(root).findIndex((one) => one.contains(target));
      const id = rows[index]?.entry.id;
      if (id !== undefined) {
        last.current = { root, element: target, id, index, ways: [id, ...above(forest, id)] };
      }
      return index;
    },
    /** Whether the focus left the tree. */
    onBlur({ currentTarget: root, relatedTarget }: FocusEvent<HTMLElement>): boolean {
      const left = !root.contains(relatedTarget as Node | null);
      if (left) last.current = null;
      return left;
    },
  };
}

const shows = (rows: readonly Row[], id: string) => rows.some(({ entry }) => entry.id === id);
