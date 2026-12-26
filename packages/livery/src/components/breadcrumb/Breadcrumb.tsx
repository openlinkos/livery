"use client";

import {
  type BreadcrumbProps,
  breadcrumb,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useArrange, useMessages } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";
import { Link } from "../link/Link.tsx";

export function Breadcrumb(props: BreadcrumbProps) {
  const { items, ref } = withDefaults(breadcrumb, props);
  const message = useMessages(breadcrumb);
  const arrange = useArrange(breadcrumb);
  // A landmark with nothing in it would only be in the way.
  if (items.length === 0) return null;
  const entries = items.map(({ id, label, href }, index) => (
    <li key={id} {...partAttributes(breadcrumb, "entry")}>
      {arrange("entry", {
        link: (
          <Link href={href} emphasis="quiet">
            {label}
          </Link>
        ),
        separator: index < items.length - 1 && (
          <span {...partAttributes(breadcrumb, "separator")}>
            <Icon name="chevron-end" />
          </span>
        ),
      })}
    </li>
  ));
  return (
    <nav {...rootAttributes(breadcrumb, {})} aria-label={message("label")} ref={ref}>
      {arrange("root", { list: <ol {...partAttributes(breadcrumb, "list")}>{entries}</ol> })}
    </nav>
  );
}
