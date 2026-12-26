"use client";

import { Input } from "@base-ui/react/input";
import {
  partAttributes,
  rootAttributes,
  type TextInputProps,
  textInput,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { pressFrame, useArrange, useField } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";

export function TextInput(props: TextInputProps) {
  const { type, label, icon, prefix, suffix, disabled, readOnly, onValueChange, ref, ...input } =
    withDefaults(textInput, props);
  const { required, invalid } = useField("TextInput", label);
  const arrange = useArrange(textInput);
  return (
    <div
      {...rootAttributes(textInput, { type, disabled, readonly: readOnly, required, invalid })}
      onPointerDown={pressFrame}
    >
      {arrange("root", {
        icon: icon && (
          <span {...partAttributes(textInput, "icon")}>
            <Icon name={icon} />
          </span>
        ),
        prefix: prefix && <span {...partAttributes(textInput, "prefix")}>{prefix}</span>,
        control: (
          <Input
            {...partAttributes(textInput, "control")}
            ref={ref}
            type={type}
            aria-label={label}
            value={input.value}
            defaultValue={input.defaultValue}
            onValueChange={(value) => onValueChange?.(value)}
            placeholder={input.placeholder}
            name={input.name}
            autoComplete={input.autoComplete}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
          />
        ),
        suffix: suffix && <span {...partAttributes(textInput, "suffix")}>{suffix}</span>,
      })}
    </div>
  );
}
