"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import {
  partAttributes,
  rootAttributes,
  type SelectProps,
  select,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { Fragment, useMemo, useState } from "react";
import {
  beside,
  useArrange,
  useControllable,
  useField,
  useMessages,
} from "../../foundation/index.ts";
import { inGroups } from "../../lists/groups.ts";
import { type OptionItem, useOptionContent } from "../../lists/options.tsx";
import { Icon } from "../icon/Icon.tsx";

export function Select<const Id extends string, const Value extends string = Id>(
  given: SelectProps<Id, Value>,
) {
  const props = given as unknown as SelectProps;
  const {
    items,
    value,
    defaultValue,
    onValueChange,
    label,
    placeholder,
    name,
    disabled,
    readOnly,
    busy,
    ref,
  } = withDefaults(select, props);
  const { required, invalid } = useField("Select", label);
  const message = useMessages(select);
  const arrange = useArrange(select);
  const [open, setOpen] = useState(false);
  const [picked, pick] = useControllable<string | null>(value, defaultValue ?? null, (id) => {
    if (id !== null) onValueChange?.(id);
  });
  const item = items.find(({ id }) => id === picked);
  const words = placeholder ?? message("choose");
  const shown = item?.label ?? picked ?? words;
  // The style sheet keeps room for it.
  const widest = useMemo(
    () => widestOf([words, ...items.map(({ label }) => label)]),
    [words, items],
  );
  return (
    <BaseSelect.Root
      value={picked}
      onValueChange={pick}
      open={open}
      onOpenChange={(next) => setOpen(next && !readOnly)}
      name={name}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
      // Only a dialog keeps a person from the page.
      modal={false}
    >
      <BaseSelect.Trigger
        {...rootAttributes(select, {
          empty: picked === null,
          open,
          busy,
          disabled,
          readonly: readOnly,
          required,
          invalid,
        })}
        ref={ref}
        aria-label={label}
        aria-busy={busy || undefined}
      >
        {arrange("root", {
          symbol: item?.icon && (
            <span {...partAttributes(select, "symbol")}>
              <Icon name={item.icon} />
            </span>
          ),
          value: (
            <span {...partAttributes(select, "value")} data-livery-widest={widest}>
              {shown}
            </span>
          ),
          mark: !busy && (
            <span {...partAttributes(select, "mark")}>
              <Icon name="chevron-down" />
            </span>
          ),
          indicator: busy && <span {...partAttributes(select, "indicator")} aria-hidden="true" />,
        })}
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner {...beside} alignItemWithTrigger={false}>
          <BaseSelect.Popup {...partAttributes(select, "popup")}>
            {items.length === 0 && (
              <div {...partAttributes(select, busy ? "loading" : "empty")}>
                {message(busy ? "loading" : "nothing")}
              </div>
            )}
            <BaseSelect.List aria-busy={busy || undefined}>
              {inGroups(items, ({ group }) => group).map(({ heading, items }) => {
                const options = items.map((item) => <Option key={item.id} item={item} />);
                return heading === undefined ? (
                  <Fragment key={`:${items[0]?.id}`}>{options}</Fragment>
                ) : (
                  <BaseSelect.Group key={heading}>
                    <BaseSelect.GroupLabel {...partAttributes(select, "heading")}>
                      {heading}
                    </BaseSelect.GroupLabel>
                    {options}
                  </BaseSelect.Group>
                );
              })}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}

/** The text that takes the most room, near enough: a Chinese character is as wide as two letters. */
function widestOf(texts: readonly string[]): string {
  let [widest, most] = ["", 0];
  for (const text of texts) {
    let room = 0;
    for (const letter of text) room += letter > "\u2e80" ? 2 : 1;
    if (room > most) [widest, most] = [text, room];
  }
  return widest;
}

function Option({ item }: { readonly item: OptionItem }) {
  const content = useOptionContent(
    select,
    item,
    <BaseSelect.ItemIndicator {...partAttributes(select, "check")}>
      <Icon name="check" />
    </BaseSelect.ItemIndicator>,
  );
  return (
    <BaseSelect.Item
      {...partAttributes(select, "option")}
      value={item.id}
      label={item.label}
      disabled={item.disabled}
    >
      {content}
    </BaseSelect.Item>
  );
}
