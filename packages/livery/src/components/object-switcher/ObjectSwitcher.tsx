"use client";

import { Combobox } from "@base-ui/react/combobox";
import {
  type ObjectSwitcherProps,
  objectSwitcher,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { type ReactNode, useMemo, useRef, useState } from "react";
import {
  Apart,
  beside,
  HiddenText,
  isOfInputMethod,
  keepInside,
  staysHere,
  useAddress,
  useArrange,
  useControllable,
  useMessages,
} from "../../foundation/index.ts";
import { most, prepare, search } from "../../lists/search.ts";
import { Icon } from "../icon/Icon.tsx";
import { Identity } from "../identity/Identity.tsx";
import { Skeleton } from "../skeleton/Skeleton.tsx";

type Entry = ObjectSwitcherProps["items"][number];

export function ObjectSwitcher<const Id extends string>(given: ObjectSwitcherProps<Id>) {
  const props = given as unknown as ObjectSwitcherProps;
  const { label, items, value, defaultValue, onValueChange, actions, busy, ref } = withDefaults(
    objectSwitcher,
    props,
  );
  const message = useMessages(objectSwitcher);
  const arrange = useArrange(objectSwitcher);
  const [picked, setPicked] = useControllable<string | null>(value, defaultValue ?? null, (id) => {
    if (id !== null) onValueChange?.(id);
  });
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const prepared = useMemo(() => prepare(items), [items]);
  const { groups, count } = useMemo(() => search(prepared, text), [prepared, text]);
  const ids = useMemo(
    () => groups.map((group) => ({ items: group.items.map(({ entry }) => entry.id) })),
    [groups],
  );

  const pick = (id: string) => {
    setOpen(false);
    if (id !== picked) setPicked(id);
  };

  const current = items.find(({ id }) => id === picked);
  const unknown = busy && picked !== null && !current;

  return (
    <Combobox.Root
      items={ids}
      filter={null}
      value={picked}
      onValueChange={(id) => {
        // Escape in the field would empty it.
        if (id !== null) pick(id);
      }}
      inputValue={text}
      onInputValueChange={(next, { reason }) => {
        if (reason === "input-change" || reason === "input-clear") setText(next);
      }}
      open={open}
      onOpenChange={(next) => setOpen(next)}
      onOpenChangeComplete={(next) => {
        if (!next) setText("");
      }}
      autoHighlight
    >
      <Combobox.Trigger
        // Base UI calls it a combobox, but that is the field that it opens. Its name has the value.
        role="button"
        {...rootAttributes(objectSwitcher, { open, busy })}
        aria-busy={unknown || undefined}
        ref={ref}
      >
        <HiddenText>{message("name", { label })} </HiddenText>
        {arrange("root", {
          current: !unknown && (
            <span {...partAttributes(objectSwitcher, "value")}>
              {current ? (
                <ObjectIdentity entry={current} />
              ) : (
                <Identity kind="nobody" label={picked ?? message("choose")} />
              )}
            </span>
          ),
          loading: unknown && (
            <>
              <HiddenText>{message("loading")}</HiddenText>
              <span {...partAttributes(objectSwitcher, "loading")} aria-hidden="true">
                <Skeleton shape="text" count={1} />
              </span>
            </>
          ),
          mark: (
            <span {...partAttributes(objectSwitcher, "mark")}>
              <Icon name="chevron-down" />
            </span>
          ),
        })}
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner {...beside}>
          <Apart>
            <Popup
              label={label}
              text={text}
              busy={busy}
              count={count}
              actions={actions}
              onClose={() => setOpen(false)}
            >
              {groups.map(({ heading, items: found }) => {
                const entries = found.map(({ entry }) => (
                  <SwitcherEntry key={entry.id} entry={entry} onPick={pick} />
                ));
                if (heading === undefined) return entries;
                return (
                  <Combobox.Group {...partAttributes(objectSwitcher, "group")} key={heading}>
                    <Combobox.GroupLabel {...partAttributes(objectSwitcher, "heading")}>
                      {heading}
                    </Combobox.GroupLabel>
                    {entries}
                  </Combobox.Group>
                );
              })}
            </Popup>
          </Apart>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}

function Popup({
  label,
  text,
  busy,
  count,
  actions,
  onClose,
  children,
}: Pick<ObjectSwitcherProps, "label" | "actions"> & {
  readonly text: string;
  readonly busy: boolean;
  readonly count: number;
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  const message = useMessages(objectSwitcher);
  const arrange = useArrange(objectSwitcher);
  const popup = useRef<HTMLDivElement>(null);
  const sought = text.trim();
  return (
    <Combobox.Popup
      {...partAttributes(objectSwitcher, "popup")}
      {...keepInside}
      aria-label={label}
      initialFocus={() => {
        // At once, as in the command palette, so that no letter is lost.
        const control = popup.current?.querySelector("input");
        control?.focus();
        return control ?? true;
      }}
      ref={popup}
    >
      {arrange("popup", {
        field: (
          <div {...partAttributes(objectSwitcher, "field")}>
            {arrange("field", {
              icon: (
                <span {...partAttributes(objectSwitcher, "icon")}>
                  <Icon name="search" />
                </span>
              ),
              control: (
                <Combobox.Input
                  {...partAttributes(objectSwitcher, "control")}
                  aria-label={label}
                  placeholder={message("find")}
                  enterKeyHint="go"
                  spellCheck={false}
                  onKeyDown={(event) => {
                    // As in the command palette: Space is a letter, and never picks.
                    const leading = event.key === " " && text === "";
                    if (leading || isOfInputMethod(event)) event.preventBaseUIHandler();
                  }}
                />
              ),
            })}
          </div>
        ),
        list: (
          <Combobox.List
            {...partAttributes(objectSwitcher, "list")}
            aria-label={label}
            aria-busy={busy || undefined}
          >
            {children}
            {busy && count === 0 && (
              <div aria-hidden="true">
                <Skeleton shape="rows" count={3} />
              </div>
            )}
          </Combobox.List>
        ),
        status: (
          <Combobox.Status>
            {count > most && (
              <p {...partAttributes(objectSwitcher, "rest")}>
                {message("rest", { shown: most, count })}
              </p>
            )}
            {count > 0 && count <= most && <HiddenText>{message("count", { count })}</HiddenText>}
            {count === 0 && busy && <HiddenText>{message("loading")}</HiddenText>}
            {count === 0 && !busy && (
              <p {...partAttributes(objectSwitcher, "empty")}>
                {sought ? message("noMatch", { text: sought }) : message("nothing")}
              </p>
            )}
          </Combobox.Status>
        ),
        actions: actions && (
          // biome-ignore lint/a11y/noStaticElementInteractions: hears the presses of what is in it
          // biome-ignore lint/a11y/useKeyWithClickEvents: a key on a button is a click too
          <div
            {...partAttributes(objectSwitcher, "actions")}
            onClick={(event) => {
              const pressed = (event.target as Element).closest("button, a");
              if (pressed && event.currentTarget.contains(pressed)) onClose();
            }}
          >
            {actions}
          </div>
        ),
      })}
    </Combobox.Popup>
  );
}

interface EntryProps {
  readonly entry: Entry;
  readonly onPick: (id: string) => void;
}

function SwitcherEntry({ entry, onPick }: EntryProps) {
  const { href, disabled } = entry;
  if (href === undefined || disabled) return <Option entry={entry} />;
  return <LinkOption entry={entry} href={href} onPick={onPick} />;
}

function LinkOption({ entry, href, onPick }: EntryProps & { readonly href: string }) {
  const address = useAddress(href);
  return (
    <Option
      entry={entry}
      link={{
        href,
        onClick: (event) => {
          // Base UI does not pick links. One that opens in another tab leaves this page as it is.
          event.preventBaseUIHandler();
          if (staysHere(event)) onPick(entry.id);
          address.onClick(event);
        },
      }}
    />
  );
}

function Option({
  entry,
  link,
}: {
  readonly entry: Entry;
  readonly link?: {
    readonly href: string;
    readonly onClick: NonNullable<Combobox.Item.Props["onClick"]>;
  };
}) {
  const { id, kind = "thing", disabled = false } = entry;
  const arrange = useArrange(objectSwitcher);
  return (
    <Combobox.Item
      {...partAttributes(objectSwitcher, "option", { kind, disabled })}
      value={id}
      disabled={disabled}
      onClick={link?.onClick}
      // biome-ignore lint/a11y/useAnchorContent: Base UI puts the content in
      render={link ? <a href={link.href} tabIndex={-1} draggable={false} /> : undefined}
    >
      {arrange("option", {
        identity: <ObjectIdentity entry={entry} description={entry.description} />,
        check: (
          <Combobox.ItemIndicator {...partAttributes(objectSwitcher, "check")}>
            <Icon name="check" />
          </Combobox.ItemIndicator>
        ),
      })}
    </Combobox.Item>
  );
}

function ObjectIdentity({
  entry: { label, kind = "thing", icon, picture },
  description,
}: {
  readonly entry: Entry;
  readonly description?: string | undefined;
}) {
  return (
    <Identity label={label} kind={kind} icon={icon} picture={picture} description={description} />
  );
}
