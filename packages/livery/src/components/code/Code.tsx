"use client";

import {
  type CodeProps,
  code,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useArrange, useMessages } from "../../foundation/index.ts";
import { CopyButton } from "../copy-button/CopyButton.tsx";

/** How much of the text the name of the button repeats. More is no help to someone who listens. */
const spoken = 24;

export function Code(props: CodeProps) {
  const { children, copy, ref } = withDefaults(code, props);
  const message = useMessages(code);
  const arrange = useArrange(code);
  const short = children.length > spoken ? `${children.slice(0, spoken)}…` : children;
  return (
    <span {...rootAttributes(code, {})} data-density={copy ? "compact" : undefined} ref={ref}>
      {arrange("root", {
        text: (
          <code {...partAttributes(code, "text")} dir="ltr" translate="no">
            {children}
          </code>
        ),
        copy: copy && <CopyButton text={children} label={message("copy", { text: short })} />,
      })}
    </span>
  );
}
