"use client";

import { OTPField } from "@base-ui/react/otp-field";
import {
  type OneTimeCodeInputProps,
  oneTimeCodeInput,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useId } from "react";
import { useArrange, useField, useMessages } from "../../foundation/index.ts";

export function OneTimeCodeInput(props: OneTimeCodeInputProps) {
  const {
    value,
    defaultValue,
    onValueChange,
    onValueCommit,
    length = 6,
    label,
    name,
    disabled,
    ref,
  } = withDefaults(oneTimeCodeInput, props);
  const { required, invalid } = useField("OneTimeCodeInput", label);
  const message = useMessages(oneTimeCodeInput);
  const arrange = useArrange(oneTimeCodeInput);
  const labelId = useId();
  const named = label === undefined ? undefined : labelId;
  return (
    <OTPField.Root
      {...rootAttributes(oneTimeCodeInput, {})}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(digits) => onValueChange?.(digits)}
      onValueComplete={(digits) => onValueCommit?.(digits)}
      length={length}
      name={name}
      required={required}
      disabled={disabled}
      aria-labelledby={named}
    >
      {named && (
        <span id={named} hidden>
          {label}
        </span>
      )}
      {arrange("root", {
        digits: Array.from({ length }, (_, index) => (
          <OTPField.Input
            {...partAttributes(oneTimeCodeInput, "digit", { disabled, required, invalid })}
            // biome-ignore lint/suspicious/noArrayIndexKey: the boxes are nothing but their place
            key={index}
            ref={index === 0 ? ref : undefined}
            aria-labelledby={index === 0 ? named : undefined}
            aria-label={
              index === 0 ? undefined : message("digit", { number: index + 1, count: length })
            }
          />
        )),
      })}
    </OTPField.Root>
  );
}
