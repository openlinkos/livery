"use client";

import { Field } from "@base-ui/react/field";
import {
  partAttributes,
  rootAttributes,
  type TextareaProps,
  textarea,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { pressFrame, useArrange, useField } from "../../foundation/index.ts";

export function Textarea(props: TextareaProps) {
  const {
    type,
    label,
    placeholder,
    name,
    value,
    defaultValue,
    disabled,
    readOnly,
    onValueChange,
    ref,
  } = withDefaults(textarea, props);
  const { required, invalid } = useField("Textarea", label);
  const arrange = useArrange(textarea);
  const forMachines = type === "code" && {
    spellCheck: false,
    autoCapitalize: "off",
    autoCorrect: "off",
  };
  return (
    <div
      {...rootAttributes(textarea, { type, disabled, readonly: readOnly, required, invalid })}
      onPointerDown={pressFrame}
    >
      {arrange("root", {
        control: (
          <Field.Control
            {...partAttributes(textarea, "control")}
            {...forMachines}
            render={<textarea ref={ref} />}
            aria-label={label}
            placeholder={placeholder}
            name={name}
            value={value}
            defaultValue={defaultValue}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
            onValueChange={(text) => onValueChange?.(text)}
          />
        ),
      })}
    </div>
  );
}
