"use client";

import {
  partAttributes,
  rootAttributes,
  type SectionProps,
  section,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useId } from "react";
import {
  Heading,
  UnderHeading,
  useArrange,
  useIsNested,
  useOrder,
} from "../../foundation/index.ts";

export function Section(props: SectionProps) {
  const { children, title, description, actions, ref } = withDefaults(section, props);
  const arrange = useArrange(section);
  const [list, order] = useOrder<HTMLDivElement>(children);
  const name = useId();
  const nested = useIsNested();
  const words = arrange("words", {
    title: (
      <Heading attributes={partAttributes(section, "title")} id={name}>
        {title}
      </Heading>
    ),
    description: description && (
      <div {...partAttributes(section, "description")}>{description}</div>
    ),
  });
  const head = arrange("head", {
    words: <div {...partAttributes(section, "words")}>{words}</div>,
    actions: actions && <div {...partAttributes(section, "actions")}>{actions}</div>,
  });
  return (
    <section {...rootAttributes(section, { nested })} aria-labelledby={name} ref={ref}>
      {arrange("root", {
        head: <div {...partAttributes(section, "head")}>{head}</div>,
        content: children != null && children !== false && (
          <div {...partAttributes(section, "content")} ref={list}>
            <UnderHeading>{children}</UnderHeading>
          </div>
        ),
      })}
      {order}
    </section>
  );
}
