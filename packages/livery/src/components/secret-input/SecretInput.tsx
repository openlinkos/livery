"use client";

import { PasswordFieldPreview as PasswordField } from "@base-ui/react/password-field";
import {
  partAttributes,
  rootAttributes,
  type SecretInputProps,
  secretInput,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useId, useImperativeHandle, useRef, useState } from "react";
import {
  HiddenText,
  pressFrame,
  Trigger,
  useArrange,
  useControllable,
  useField,
  useMessages,
} from "../../foundation/index.ts";
import { CopyButton } from "../copy-button/CopyButton.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";
import { newSecret } from "./secret.ts";

export function SecretInput(props: SecretInputProps) {
  const {
    value,
    defaultValue,
    onValueChange,
    type,
    generate,
    strength,
    label,
    placeholder,
    name,
    autoComplete,
    disabled,
    readOnly,
    ref,
  } = withDefaults(secretInput, props);
  const { required, invalid } = useField("SecretInput", label);
  const message = useMessages(secretInput);
  const arrange = useArrange(secretInput);
  const strengthId = useId();
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);
  const [secret, setSecret] = useControllable(value, defaultValue ?? "", onValueChange);
  const [revealed, setRevealed] = useState(false);

  const make = () => {
    setSecret(newSecret());
    setRevealed(true);
  };

  const word = strength && message(strength);
  const sentence = word && message("strength", { strength: word });
  return (
    <PasswordField.Root revealed={revealed} onRevealedChange={setRevealed} disabled={disabled}>
      <div
        {...rootAttributes(secretInput, {
          type,
          strength,
          revealed,
          disabled,
          readonly: readOnly,
          required,
          invalid,
        })}
        onPointerDown={pressFrame}
      >
        {arrange("root", {
          control: (
            <PasswordField.Input
              {...partAttributes(secretInput, "control")}
              ref={input}
              autoComplete={type === "token" ? "off" : (autoComplete ?? "current-password")}
              aria-label={label}
              aria-describedby={word ? strengthId : undefined}
              placeholder={placeholder}
              name={name}
              value={secret}
              required={required}
              readOnly={readOnly}
              onValueChange={(next: string) => setSecret(next)}
            />
          ),
          strength: word && (
            <span {...partAttributes(secretInput, "strength")} aria-hidden="true">
              {word}
            </span>
          ),
          buttons: (
            <span {...partAttributes(secretInput, "buttons")}>
              {arrange("buttons", {
                generate: generate && !readOnly && (
                  <IconButton
                    icon="generate"
                    emphasis="quiet"
                    label={message("generate")}
                    disabled={disabled}
                    onPress={make}
                  />
                ),
                copy: (generate || readOnly) && !disabled && secret !== "" && (
                  <span {...partAttributes(secretInput, "copy")}>
                    <CopyButton text={secret} label={message("copy")} />
                  </span>
                ),
                reveal: (
                  <PasswordField.Toggle
                    render={(trigger) => (
                      <Trigger {...trigger}>
                        <IconButton
                          icon={revealed ? "hide" : "reveal"}
                          emphasis="quiet"
                          toggle={revealed ? "on" : "off"}
                          label={message("reveal")}
                          disabled={disabled}
                        />
                      </Trigger>
                    )}
                  />
                ),
              })}
            </span>
          ),
        })}
        <span id={strengthId} hidden>
          {sentence}
        </span>
        <HiddenText>
          <span role="status">{sentence}</span>
        </HiddenText>
      </div>
    </PasswordField.Root>
  );
}
