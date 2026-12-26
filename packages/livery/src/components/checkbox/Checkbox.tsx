"use client";

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { CheckboxGroup } from "@base-ui/react/checkbox-group";
import {
  type CheckboxProps,
  checkbox,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { type Ref, useContext, useId } from "react";
import {
  AlsoNamedBy,
  FieldContext,
  HiddenText,
  useArrange,
  useControllable,
  useField,
} from "../../foundation/index.ts";
import { Mark } from "./Mark.tsx";

type Item = NonNullable<CheckboxProps["items"]>[number];

/** What a form gets for a single box, as from a checkbox of the browser. */
const on = "on";

export function Checkbox<const Id extends string = never, const Value extends string = Id>(
  given: CheckboxProps<Id, Value>,
) {
  const props = given as CheckboxProps;
  const {
    label,
    description,
    labelHidden,
    items,
    value,
    defaultValue,
    onValueChange,
    mixed,
    name,
    disabled,
    readOnly,
    ref,
  } = withDefaults(checkbox, props);
  const inField = useContext(FieldContext) !== undefined;
  const { required, invalid } = useField("Checkbox", label);
  const arrange = useArrange(checkbox);
  const [picked, pick] = useControllable<boolean | readonly string[]>(
    value,
    defaultValue ?? (items ? [] : false),
    onValueChange as ((value: boolean | readonly string[]) => void) | undefined,
  );
  const ticked = typeof picked === "boolean" ? (picked ? [on] : []) : picked;
  const change = (next: readonly string[]) => {
    if (!items) return pick(next.includes(on));
    const place = (id: string) => items.findIndex((item) => item.id === id);
    pick([...next].sort((one, other) => place(one) - place(other)));
  };
  // One box alone is no group. In a field it is, since the label of the field is not its own.
  const isGroup = items !== undefined || inField;
  const all: readonly Item[] = items ?? [{ id: on, label: label ?? "", description }];
  return (
    <CheckboxGroup
      {...rootAttributes(checkbox, {})}
      role={isGroup ? "group" : undefined}
      aria-label={items && label}
      value={ticked as string[]}
      onValueChange={change}
      disabled={disabled}
    >
      {arrange("root", {
        options: all.map((item, index) => (
          <Option
            key={item.id}
            ref={index === 0 ? ref : undefined}
            item={{ ...item, disabled: disabled || item.disabled }}
            name={name}
            labelHidden={!items && labelHidden}
            states={{
              checked: ticked.includes(item.id),
              mixed: !items && mixed,
              readonly: readOnly,
              required,
              invalid,
            }}
            // A group is not answered by ticking every box in it.
            required={required && !items}
          />
        )),
      })}
    </CheckboxGroup>
  );
}

function Option({
  item: { id, label, description, disabled },
  name,
  labelHidden,
  states,
  required,
  ref,
}: {
  readonly item: Item;
  readonly name: string | undefined;
  readonly labelHidden: boolean | undefined;
  readonly states: Readonly<
    Record<"checked" | "mixed" | "readonly" | "required" | "invalid", boolean | undefined>
  >;
  readonly required: boolean;
  readonly ref: Ref<HTMLElement> | undefined;
}) {
  const arrange = useArrange(checkbox);
  const key = useId();
  const alsoNamedBy = useContext(AlsoNamedBy);
  const ids = { box: `${key}box`, label: `${key}label`, description: `${key}description` };
  return (
    <div {...partAttributes(checkbox, "option", { disabled })}>
      {arrange("option", {
        box: (
          <BaseCheckbox.Root
            {...partAttributes(checkbox, "box", states)}
            ref={ref}
            id={ids.box}
            value={id}
            name={name}
            indeterminate={states.mixed}
            required={required}
            disabled={disabled}
            readOnly={states.readonly}
            aria-labelledby={alsoNamedBy ? `${ids.label} ${alsoNamedBy}` : ids.label}
            // What the field says describes the group. Again at every box it would only delay.
            render={(attributes) => (
              <span {...attributes} aria-describedby={description && ids.description} />
            )}
          >
            <Mark checked={states.checked} mixed={states.mixed} />
          </BaseCheckbox.Root>
        ),
        label: labelHidden ? (
          <label data-livery-own="" id={ids.label} htmlFor={ids.box}>
            <HiddenText>{label}</HiddenText>
          </label>
        ) : (
          <label {...partAttributes(checkbox, "label")} id={ids.label} htmlFor={ids.box}>
            {label}
          </label>
        ),
        description: description && (
          <span {...partAttributes(checkbox, "description")} id={ids.description}>
            {description}
          </span>
        ),
      })}
    </div>
  );
}
