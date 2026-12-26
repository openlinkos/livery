"use client";

import {
  partAttributes,
  rootAttributes,
  type ShortcutProps,
  shortcut,
} from "@openlinkos/livery-spec/runtime";
import { Fragment } from "react";
import { HiddenText, useArrange, useMessages } from "../../foundation/index.ts";
import { type KeyCap, readKeys, useApple } from "../../foundation/keys.ts";

export function Shortcut({ keys, ref }: ShortcutProps) {
  const message = useMessages(shortcut);
  const arrange = useArrange(shortcut);
  const steps = readKeys(keys, useApple());

  const spoken = (cap: KeyCap) => ("word" in cap ? message(cap.word) : cap.character);
  const shown = (cap: KeyCap) => ("sign" in cap ? cap.sign : spoken(cap));

  return (
    <kbd {...rootAttributes(shortcut, {})} ref={ref}>
      <HiddenText>
        {steps.map((step) => step.map(spoken).join(" ")).join(` ${message("between")} `)}
      </HiddenText>
      {arrange("root", {
        keys: steps.map((step, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the steps are their order
          <Fragment key={index}>
            {index > 0 && (
              <span {...partAttributes(shortcut, "between")} aria-hidden="true">
                {message("between")}
              </span>
            )}
            {step.map((cap) => (
              <span {...partAttributes(shortcut, "key")} key={shown(cap)} aria-hidden="true">
                {shown(cap)}
              </span>
            ))}
          </Fragment>
        )),
      })}
    </kbd>
  );
}
