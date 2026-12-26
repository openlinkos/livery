"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import {
  type ComboboxProps,
  combobox,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { Fragment, type KeyboardEvent, useRef, useState } from "react";
import {
  beside,
  isOfInputMethod,
  KeepsOrder,
  Trigger,
  useArrange,
  useControllable,
  useEmptied,
  useField,
  useLivery,
  useMessages,
} from "../../foundation/index.ts";
import { useCommit } from "../../lists/commit.ts";
import type { Group } from "../../lists/groups.ts";
import { useOptionContent } from "../../lists/options.tsx";
import { most } from "../../lists/search.ts";
import { Icon } from "../icon/Icon.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";
import { Tag } from "../tag/Tag.tsx";
import { type ComboboxItem, useFitting, useKnown } from "./search.ts";

type Choice = string | null | readonly string[];

export function Combobox<const Id extends string, const Value extends string = Id>(
  given: ComboboxProps<Id, Value>,
) {
  const props = given as unknown as ComboboxProps;
  const {
    items,
    multiple,
    defaultValue,
    clearable,
    onSearchCommit,
    label,
    placeholder,
    name,
    disabled,
    readOnly,
    busy,
    ref,
  } = withDefaults(combobox, props);
  const { required, invalid } = useField("Combobox", label);
  const { locale } = useLivery();
  const message = useMessages(combobox);
  const arrange = useArrange(combobox);
  const [open, setOpen] = useState(false);
  const [words, setWords] = useState("");
  const commit = useCommit(words, onSearchCommit);
  const { value, change, onBlur } = useEmptied<Exclude<Choice, null>>("Combobox", {
    ...props,
    clearable: clearable ?? false,
  });
  const [picked, pick] = useControllable<Choice>(
    value,
    defaultValue ?? (multiple ? [] : null),
    change,
  );
  const ids = typeof picked === "string" ? [picked] : (picked ?? []);

  const chips = useRef<HTMLDivElement>(null);
  const known = useKnown(items);
  const labelOf = (id: string) => known.get(id)?.label ?? id;
  // What the project found for these words is shown as it is.
  const { groups, count } = useFitting(items, onSearchCommit ? "" : words);

  const type = (next: string, reason: string) => {
    const typed = reason === "input-change" ? next.trim() : "";
    setWords(typed);
    commit.soon();
  };
  // Base UI takes Escape in a closed control as a wish to clear it. In a dialog that loses an
  // answer, and does not close the dialog.
  const press = (event: KeyboardEvent & { preventBaseUIHandler?: () => void }) => {
    const clears = event.key === "Escape" && !open;
    if (clears || isOfInputMethod(event)) event.preventBaseUIHandler?.();
  };

  const control = (
    <BaseCombobox.Input
      {...partAttributes(combobox, "control")}
      ref={ref}
      aria-label={label}
      placeholder={ids.length > 0 ? undefined : (placeholder ?? message("search"))}
      {...commit.composition}
      onKeyDown={press}
    />
  );
  return (
    <BaseCombobox.Root
      items={groups}
      multiple={multiple}
      value={picked as string | null}
      onValueChange={(next: Choice) => pick(multiple ? [...(next ?? [])] : next)}
      onInputValueChange={(next, { reason }) => type(next, reason)}
      itemToStringLabel={labelOf}
      filter={null}
      autoHighlight
      locale={locale}
      open={open}
      onOpenChange={(next) => setOpen(next && !readOnly)}
      name={name}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
    >
      <BaseCombobox.InputGroup
        {...rootAttributes(combobox, {
          empty: ids.length === 0,
          open,
          busy,
          disabled,
          readonly: readOnly,
          required,
          invalid,
        })}
        onBlur={onBlur}
      >
        {arrange("root", {
          control: multiple ? (
            <BaseCombobox.Chips role="presentation" ref={chips}>
              <KeepsOrder list={chips} of={picked} />
              {ids.map((id) => (
                <BaseCombobox.Chip
                  {...partAttributes(combobox, "picked")}
                  key={id}
                  role="group"
                  aria-label={labelOf(id)}
                >
                  {readOnly || disabled ? (
                    <Tag label={labelOf(id)} />
                  ) : (
                    <BaseCombobox.ChipRemove
                      render={(trigger) => (
                        <Trigger {...trigger}>
                          {/* Base UI takes it away, and gives the focus to the control. */}
                          <Tag label={labelOf(id)} onRemove={() => {}} />
                        </Trigger>
                      )}
                    />
                  )}
                </BaseCombobox.Chip>
              ))}
              {control}
            </BaseCombobox.Chips>
          ) : (
            control
          ),
          clear: (multiple || clearable) && ids.length > 0 && !readOnly && !disabled && (
            <span {...partAttributes(combobox, "clear")}>
              <BaseCombobox.Clear
                render={(trigger) => (
                  <Trigger {...trigger}>
                    <IconButton icon="close" emphasis="quiet" label={message("clear")} />
                  </Trigger>
                )}
              />
            </span>
          ),
          mark: !busy && (
            <span {...partAttributes(combobox, "mark")}>
              <Icon name="chevron-down" />
            </span>
          ),
          indicator: busy && <span {...partAttributes(combobox, "indicator")} aria-hidden="true" />,
        })}
      </BaseCombobox.InputGroup>
      <BaseCombobox.Portal>
        <BaseCombobox.Positioner {...beside}>
          <BaseCombobox.Popup {...partAttributes(combobox, "popup")} aria-busy={busy || undefined}>
            <Options known={known} groups={groups} count={count} busy={busy} words={words} />
          </BaseCombobox.Popup>
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    </BaseCombobox.Root>
  );
}

function Options({
  known,
  groups,
  count,
  busy,
  words,
}: {
  readonly known: ReadonlyMap<string, ComboboxItem>;
  readonly groups: readonly Group<string>[];
  readonly count: number;
  readonly busy: boolean | undefined;
  readonly words: string;
}) {
  const message = useMessages(combobox);
  return (
    <>
      <BaseCombobox.List>
        {groups.map(({ heading, items }) => {
          const options = items.map((id) => {
            const item = known.get(id);
            return item && <Option key={id} item={item} />;
          });
          return heading === undefined ? (
            <Fragment key={`:${items[0]}`}>{options}</Fragment>
          ) : (
            <BaseCombobox.Group key={heading}>
              <BaseCombobox.GroupLabel {...partAttributes(combobox, "heading")}>
                {heading}
              </BaseCombobox.GroupLabel>
              {options}
            </BaseCombobox.Group>
          );
        })}
      </BaseCombobox.List>
      <BaseCombobox.Status>
        {busy && <div {...partAttributes(combobox, "loading")}>{message("loading")}</div>}
        {!busy && count === 0 && (
          <div {...partAttributes(combobox, "empty")}>
            {words ? message("noMatch", { text: words }) : message("nothing")}
          </div>
        )}
        {count > most && (
          <div {...partAttributes(combobox, "rest")}>{message("rest", { shown: most, count })}</div>
        )}
      </BaseCombobox.Status>
    </>
  );
}

function Option({ item }: { readonly item: ComboboxItem }) {
  const content = useOptionContent(
    combobox,
    item,
    <BaseCombobox.ItemIndicator {...partAttributes(combobox, "check")}>
      <Icon name="check" />
    </BaseCombobox.ItemIndicator>,
  );
  return (
    <BaseCombobox.Item
      {...partAttributes(combobox, "option")}
      value={item.id}
      disabled={item.disabled}
    >
      {content}
    </BaseCombobox.Item>
  );
}
