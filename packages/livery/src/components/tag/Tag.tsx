"use client";

import {
  partAttributes,
  rootAttributes,
  type TagProps,
  tag,
} from "@openlinkos/livery-spec/runtime";
import { useRef } from "react";
import { useArrange, useMessages } from "../../foundation/index.ts";
import { IconButton } from "../icon-button/IconButton.tsx";
import { useFocusNext } from "./next-button.ts";

export function Tag({ label, onRemove, ref }: TagProps) {
  const message = useMessages(tag);
  const arrange = useArrange(tag);
  const button = useRef<HTMLElement>(null);
  const focusNextAfter = useFocusNext(tag);
  return (
    // A tag is a small thing, so the button in it is one as well.
    <span {...rootAttributes(tag, {})} data-density="compact" ref={ref}>
      {arrange("root", {
        label: <span {...partAttributes(tag, "label")}>{label}</span>,
        remove: onRemove && (
          <IconButton
            ref={button}
            icon="close"
            label={message("remove", { label })}
            onPress={() => {
              focusNextAfter(button.current);
              onRemove();
            }}
          />
        ),
      })}
    </span>
  );
}
