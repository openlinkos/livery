"use client";

import { Field } from "@base-ui/react/field";
import { NumberField } from "@base-ui/react/number-field";
import {
  type DurationInputProps,
  durationInput,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useId, useState } from "react";
import {
  FieldContext,
  pressFrame,
  useArrange,
  useControllable,
  useEmptied,
  useField,
  useLivery,
  useMessages,
} from "../../foundation/index.ts";
import { Select } from "../select/Select.tsx";

const seconds = { second: 1, minute: 60, hour: 3600, day: 86_400 } as const;
type Unit = keyof typeof seconds;
const units = Object.keys(seconds) as Unit[];

const format = { useGrouping: false, maximumFractionDigits: 6 } as const;
/** Takes off what counting in twos adds to a fraction. */
const exact = (number: number) => Math.round(number * 1e6) / 1e6;

export function DurationInput(props: DurationInputProps) {
  const {
    defaultValue,
    clearable,
    min,
    max,
    precision,
    label,
    placeholder,
    name,
    disabled,
    readOnly,
    ref,
  } = withDefaults(durationInput, props);
  const { value, change: give, onBlur } = useEmptied("DurationInput", { ...props, clearable });
  const { required, invalid } = useField("DurationInput", label);
  const { locale } = useLivery();
  const message = useMessages(durationInput);
  const arrange = useArrange(durationInput);
  const unitId = useId();

  const offered = units.slice(units.indexOf(precision));
  const possible = offered.filter(
    (one) => one === precision || max === undefined || seconds[one] <= max,
  );
  const unitFor = (length: number | null): Unit =>
    (length && possible.findLast((one) => length % seconds[one] === 0)) || precision;

  const [length, setLength] = useControllable<number | null>(value, defaultValue ?? null, give);
  // The unit follows the length when that comes from the project, and stays while a person types.
  const [shown, setShown] = useState({ length, unit: unitFor(length) });
  if (shown.length !== length) setShown({ length, unit: unitFor(length) });
  const unit = possible.includes(shown.unit) ? shown.unit : precision;

  const change = (amount: number | null, next: Unit) => {
    const changed = amount === null ? null : exact(amount * seconds[next]);
    setShown({ length: changed, unit: next });
    if (changed !== length) setLength(changed);
  };
  const amount = length === null ? null : exact(length / seconds[unit]);
  const words = (one: Unit) => nameOf(one, amount ?? 0, locale);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: hears when the focus leaves what is inside
    <div {...rootAttributes(durationInput, { precision })} onBlur={onBlur}>
      {arrange("root", {
        frame: (
          <NumberField.Root
            {...partAttributes(durationInput, "frame", {
              disabled,
              readonly: readOnly,
              required,
              invalid,
            })}
            render={<div onPointerDown={pressFrame} />}
            value={amount}
            min={min === undefined ? undefined : min / seconds[unit]}
            max={max === undefined ? undefined : max / seconds[unit]}
            allowOutOfRange
            format={format}
            locale={locale}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
            onValueChange={(next) => change(next, unit)}
          >
            <NumberField.Input
              {...partAttributes(durationInput, "control")}
              ref={ref}
              aria-label={label}
              aria-describedby={unitId}
              aria-roledescription={message("amount")}
              placeholder={placeholder}
            />
          </NumberField.Root>
        ),
        unit: (
          <div {...partAttributes(durationInput, "unit")}>
            {/* It describes the amount. The control for the unit would only give its name. */}
            <span id={unitId} hidden={possible.length > 1}>
              {words(unit)}
            </span>
            {possible.length > 1 && (
              // The `Field` names the amount. The unit has a name of its own.
              <Field.Root>
                <FieldContext value={undefined}>
                  <Select
                    label={message("unit")}
                    items={offered.map((one) => ({
                      id: one,
                      label: words(one),
                      disabled: !possible.includes(one),
                    }))}
                    value={unit}
                    onValueChange={(next) => change(amount, next as Unit)}
                    disabled={disabled}
                    readOnly={readOnly}
                  />
                </FieldContext>
              </Field.Root>
            )}
          </div>
        ),
      })}
      {name && (
        <input
          type="hidden"
          name={name}
          value={length === null ? "" : length}
          disabled={disabled}
        />
      )}
    </div>
  );
}

/** The unit in the language of the interface, as it stands behind this amount. */
function nameOf(unit: Unit, amount: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" })
    .formatToParts(amount)
    .filter(({ type }) => type === "unit")
    .map(({ value }) => value)
    .join(" ");
}
