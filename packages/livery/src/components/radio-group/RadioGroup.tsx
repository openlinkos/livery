"use client";

import { Field } from "@base-ui/react/field";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import {
  partAttributes,
  type RadioGroupProps,
  radioGroup,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { type Ref, useContext, useId } from "react";
import { FieldContext, useArrange, useControllable, useField } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";

export function RadioGroup<const Id extends string, const Value extends string = Id>(
  given: RadioGroupProps<Id, Value>,
) {
  const props = given as unknown as RadioGroupProps;
  const {
    items,
    emphasis,
    value,
    defaultValue,
    onValueChange,
    label,
    name,
    disabled,
    readOnly,
    ref,
  } = withDefaults(radioGroup, props);
  const { required, invalid } = useField("RadioGroup", label);
  const arrange = useArrange(radioGroup);
  const [picked, pick] = useControllable<string | null>(value, defaultValue ?? null, (id) => {
    if (id !== null) onValueChange?.(id);
  });
  return (
    <BaseRadioGroup
      {...rootAttributes(radioGroup, { emphasis, readonly: readOnly, required, invalid })}
      aria-label={label}
      value={picked}
      onValueChange={(id) => pick(id)}
      name={name}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
    >
      {arrange("root", {
        options: items.map((item, index) => (
          <Option
            key={item.id}
            ref={index === 0 ? ref : undefined}
            item={item}
            checked={item.id === picked}
            disabled={disabled || item.disabled}
          />
        )),
      })}
    </BaseRadioGroup>
  );
}

function Option({
  item: { id, label, description, icon },
  checked,
  disabled,
  ref,
}: {
  readonly item: RadioGroupProps["items"][number];
  readonly checked: boolean;
  readonly disabled: boolean | undefined;
  readonly ref: Ref<HTMLElement> | undefined;
}) {
  const arrange = useArrange(radioGroup);
  const inField = useContext(FieldContext) !== undefined;
  const key = useId();
  const ids = { ring: `${key}ring`, label: `${key}label`, description: `${key}description` };
  // Without it the label of the field would belong to the first option, and pick it when pressed.
  const Item = inField ? Field.Item : "div";
  return (
    <Item {...partAttributes(radioGroup, "option", { checked, disabled })}>
      {arrange("option", {
        ring: (
          <Radio.Root
            {...partAttributes(radioGroup, "ring")}
            ref={ref}
            id={ids.ring}
            value={id}
            disabled={disabled}
            aria-labelledby={ids.label}
            // What the field says describes the group. Again at every option it would only delay.
            render={(attributes) => (
              <span {...attributes} aria-describedby={description && ids.description} />
            )}
          />
        ),
        icon: icon && (
          <span {...partAttributes(radioGroup, "icon")}>
            <Icon name={icon} />
          </span>
        ),
        label: (
          <label {...partAttributes(radioGroup, "label")} id={ids.label} htmlFor={ids.ring}>
            {label}
          </label>
        ),
        description: description && (
          <span {...partAttributes(radioGroup, "description")} id={ids.description}>
            {description}
          </span>
        ),
      })}
    </Item>
  );
}
