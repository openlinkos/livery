"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import {
  partAttributes,
  partSelector,
  rootAttributes,
  type SwitchProps,
  switchControl,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useId, useRef } from "react";
import {
  HiddenText,
  KeepsOrder,
  useArrange,
  useBothRefs,
  useControllable,
  useField,
} from "../../foundation/index.ts";

export function Switch(props: SwitchProps) {
  const {
    label,
    description,
    labelHidden,
    value,
    defaultValue,
    onValueChange,
    busy,
    name,
    disabled,
    readOnly,
    ref,
  } = withDefaults(switchControl, props);
  const { required, invalid } = useField("Switch", label);
  const arrange = useArrange(switchControl);
  const [checked, turn] = useControllable(value, defaultValue ?? false, onValueChange);
  const track = useRef<HTMLElement>(null);
  const bothRefs = useBothRefs(track, ref);
  const key = useId();
  const ids = { track: `${key}track`, label: `${key}label`, description: `${key}description` };
  return (
    <div
      {...rootAttributes(switchControl, {
        checked,
        busy,
        disabled,
        readonly: readOnly,
        required,
        invalid,
      })}
    >
      {arrange("root", {
        track: (
          <BaseSwitch.Root
            {...partAttributes(switchControl, "track")}
            ref={bothRefs}
            id={ids.track}
            checked={checked}
            onCheckedChange={(next) => turn(next)}
            value="on"
            name={name}
            required={required}
            disabled={disabled}
            readOnly={readOnly || busy}
            aria-busy={busy || undefined}
            aria-labelledby={label && ids.label}
            aria-describedby={description && ids.description}
          >
            <BaseSwitch.Thumb {...partAttributes(switchControl, "thumb")}>
              {busy && <span {...partAttributes(switchControl, "indicator")} />}
            </BaseSwitch.Thumb>
            <KeepsOrder list={track} of={checked} parts={partSelector(switchControl, "thumb")} />
          </BaseSwitch.Root>
        ),
        label:
          label &&
          (labelHidden ? (
            <label data-livery-own="" id={ids.label} htmlFor={ids.track}>
              <HiddenText>{label}</HiddenText>
            </label>
          ) : (
            <label {...partAttributes(switchControl, "label")} id={ids.label} htmlFor={ids.track}>
              {label}
            </label>
          )),
        description: description && (
          <span {...partAttributes(switchControl, "description")} id={ids.description}>
            {description}
          </span>
        ),
      })}
    </div>
  );
}
