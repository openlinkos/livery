"use client";

import { NumberField } from "@base-ui/react/number-field";
import {
  type NumberInputProps,
  numberInput,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useId } from "react";
import {
  pressFrame,
  Trigger,
  useArrange,
  useEmptied,
  useField,
  useLivery,
  useMessages,
} from "../../foundation/index.ts";
import { IconButton } from "../icon-button/IconButton.tsx";

/** Shows every digit there is. The numbers are ports, limits and shares, not sums of money. */
const format = { useGrouping: false, maximumFractionDigits: 20 } as const;

const steppers = [
  { Part: NumberField.Decrement, icon: "chevron-down", message: "decrease" },
  { Part: NumberField.Increment, icon: "chevron-up", message: "increase" },
] as const;

export function NumberInput(props: NumberInputProps) {
  const {
    defaultValue,
    min,
    max,
    step = 1,
    unit,
    label,
    placeholder,
    name,
    disabled,
    readOnly,
    clearable,
    ref,
  } = withDefaults(numberInput, props);
  const { value, change, onBlur } = useEmptied("NumberInput", { ...props, clearable });
  const { required, invalid } = useField("NumberInput", label);
  const { locale } = useLivery();
  const message = useMessages(numberInput);
  const arrange = useArrange(numberInput);
  const unitId = useId();
  return (
    <NumberField.Root
      {...rootAttributes(numberInput, { disabled, readonly: readOnly, required, invalid })}
      // biome-ignore lint/a11y/noStaticElementInteractions: hears when the focus leaves what is inside
      render={<div onPointerDown={pressFrame} onBlur={onBlur} />}
      value={value}
      defaultValue={defaultValue ?? undefined}
      min={min}
      max={max}
      step={step}
      largeStep={step * 10}
      allowOutOfRange
      format={format}
      locale={locale}
      name={name}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
      onValueChange={change}
    >
      {arrange("root", {
        control: (
          <NumberField.Input
            {...partAttributes(numberInput, "control")}
            ref={ref}
            aria-label={label}
            aria-describedby={unit ? unitId : undefined}
            aria-roledescription={message("kind")}
            placeholder={placeholder}
          />
        ),
        unit: unit && (
          <span {...partAttributes(numberInput, "unit")} id={unitId}>
            {unit}
          </span>
        ),
        steppers: !readOnly && (
          <span {...partAttributes(numberInput, "steppers")}>
            {steppers.map(({ Part, icon, message: name }) => (
              <Part
                key={name}
                render={(trigger, state) => (
                  <Trigger {...trigger}>
                    <IconButton
                      emphasis="quiet"
                      icon={icon}
                      label={message(name)}
                      disabled={state.disabled}
                    />
                  </Trigger>
                )}
              />
            ))}
          </span>
        ),
      })}
    </NumberField.Root>
  );
}
