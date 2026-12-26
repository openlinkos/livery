"use client";

import { Field } from "@base-ui/react/field";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  partAttributes,
  rootAttributes,
  type SegmentedControlProps,
  segmentedControl,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { type Ref, useContext } from "react";
import {
  FieldContext,
  Rolling,
  useArrange,
  useControllable,
  useField,
  useLivery,
} from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";

export function SegmentedControl<const Id extends string, const Value extends string = Id>(
  given: SegmentedControlProps<Id, Value>,
) {
  const props = given as unknown as SegmentedControlProps;
  const { items, value, defaultValue, onValueChange, label, name, disabled, readOnly, ref } =
    withDefaults(segmentedControl, props);
  const { required, invalid } = useField("SegmentedControl", label);
  const arrange = useArrange(segmentedControl);
  const first = items.find((item) => !item.disabled) ?? items[0];
  const [picked, pick] = useControllable(value, defaultValue ?? first?.id ?? "", onValueChange);
  return (
    <RadioGroup
      {...rootAttributes(segmentedControl, { readonly: readOnly, required, invalid })}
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
    </RadioGroup>
  );
}

function Option({
  item: { id, label, icon, count },
  checked,
  disabled,
  ref,
}: {
  readonly item: SegmentedControlProps["items"][number];
  readonly checked: boolean;
  readonly disabled: boolean | undefined;
  readonly ref: Ref<HTMLElement> | undefined;
}) {
  const arrange = useArrange(segmentedControl);
  const { locale } = useLivery();
  const inField = useContext(FieldContext) !== undefined;
  // Without it the label of the field would belong to the first option, and pick it when pressed.
  const Item = inField ? Field.Item : "span";
  return (
    <Item>
      <Radio.Root
        {...partAttributes(segmentedControl, "option", { checked, disabled })}
        ref={ref}
        value={id}
        disabled={disabled}
        // It is named by what stands in it, and what the field says describes the group.
        render={(attributes) => (
          <span {...attributes} aria-labelledby={undefined} aria-describedby={undefined} />
        )}
      >
        {arrange("option", {
          icon: icon && (
            <span {...partAttributes(segmentedControl, "icon")}>
              <Icon name={icon} />
            </span>
          ),
          label: <span {...partAttributes(segmentedControl, "label")}>{label}</span>,
          // Without the space the two run into each other when they are read out.
          count: count !== undefined && (
            <>
              {" "}
              <span {...partAttributes(segmentedControl, "count")}>
                <Rolling value={count} text={new Intl.NumberFormat(locale).format(count)} />
              </span>
            </>
          ),
        })}
      </Radio.Root>
    </Item>
  );
}
