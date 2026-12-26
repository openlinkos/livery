"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import {
  type LinkProps,
  link,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import type { ComponentProps } from "react";
import {
  HiddenText,
  useAddress,
  useArrange,
  useMessages,
  useTrigger,
} from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";

export function Link(props: LinkProps) {
  const { children, href, emphasis, external, ref } = withDefaults(link, props);
  const { ref: merged, type: _, ...trigger } = useTrigger(ref);
  const address = mergeProps<"a">(trigger as ComponentProps<"a">, useAddress(href, { external }));
  const message = useMessages(link);
  const arrange = useArrange(link);
  return (
    <a {...address} {...rootAttributes(link, { emphasis, external })} ref={merged}>
      {arrange("root", {
        words: children,
        mark: external && (
          <span {...partAttributes(link, "mark")}>
            <Icon name="external" />
            <HiddenText> {message("newTab")}</HiddenText>
          </span>
        ),
      })}
    </a>
  );
}
