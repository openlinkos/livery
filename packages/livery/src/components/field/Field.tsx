"use client";

import { Field as BaseField } from "@base-ui/react/field";
import {
  type FieldProps,
  field,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useContext, useLayoutEffect, useMemo, useRef } from "react";
import { FieldContext, FormContext, useArrange, useBothRefs } from "../../foundation/index.ts";

export function Field(props: FieldProps) {
  const { children, label, help, error, required, labelPosition, ref } = withDefaults(field, props);
  const arrange = useArrange(field);
  const invalid = Boolean(error);
  const context = useMemo(() => ({ required, invalid }), [required, invalid]);
  const root = useRef<HTMLDivElement>(null);
  const noteInForm = useContext(FormContext);
  useLayoutEffect(() => {
    if (!invalid || !noteInForm || !root.current) return;
    return noteInForm({ label, element: root.current });
  }, [invalid, noteInForm, label]);
  return (
    <FieldContext value={context}>
      <BaseField.Root
        {...rootAttributes(field, { labelPosition, required, invalid })}
        invalid={invalid}
        ref={useBothRefs(root, ref)}
      >
        {arrange("root", {
          words: (
            <div {...partAttributes(field, "words")}>
              {arrange("words", {
                label: (
                  <BaseField.Label {...partAttributes(field, "label")}>
                    {arrange("label", {
                      words: label,
                      mark: required && (
                        <span {...partAttributes(field, "mark")} aria-hidden="true">
                          *
                        </span>
                      ),
                    })}
                  </BaseField.Label>
                ),
                help: help && (
                  <BaseField.Description {...partAttributes(field, "help")} render={<div />}>
                    {help}
                  </BaseField.Description>
                ),
              })}
            </div>
          ),
          answer: (
            <div {...partAttributes(field, "answer")}>
              {arrange("answer", {
                control: <div {...partAttributes(field, "control")}>{children}</div>,
                error: invalid && (
                  <BaseField.Error {...partAttributes(field, "error")} match={true}>
                    {error}
                  </BaseField.Error>
                ),
              })}
            </div>
          ),
        })}
      </BaseField.Root>
    </FieldContext>
  );
}
