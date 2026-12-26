"use client";

import {
  type CardProps,
  card,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useId } from "react";
import { Heading, report, UnderHeading, useAddress, useArrange } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";
import { StatusBadge } from "../status-badge/StatusBadge.tsx";

export function Card(props: CardProps) {
  const { title, href, description, icon, statusLabel, status, children, actions, ref } =
    withDefaults(card, props);
  const arrange = useArrange(card);
  const name = useId();
  if (status !== "neutral" && !statusLabel) report("Card has a `status` without a `statusLabel`.");
  const words = arrange("words", {
    title: (
      <Heading attributes={partAttributes(card, "title")} id={name}>
        {href === undefined ? title : <TitleLink href={href}>{title}</TitleLink>}
      </Heading>
    ),
    badge: statusLabel && (
      <span {...partAttributes(card, "badge")}>
        <StatusBadge status={status} label={statusLabel} />
      </span>
    ),
    description: description && <div {...partAttributes(card, "description")}>{description}</div>,
  });
  const head = arrange("head", {
    icon: icon && (
      <span {...partAttributes(card, "icon")}>
        <Icon name={icon} />
      </span>
    ),
    words: <div {...partAttributes(card, "words")}>{words}</div>,
    actions: actions && <div {...partAttributes(card, "actions")}>{actions}</div>,
  });
  return (
    <article {...rootAttributes(card, { status })} aria-labelledby={name} ref={ref}>
      {arrange("root", {
        head: <div {...partAttributes(card, "head")}>{head}</div>,
        content: children && (
          <div {...partAttributes(card, "content")}>
            <UnderHeading>{children}</UnderHeading>
          </div>
        ),
      })}
    </article>
  );
}

/** The only link of the card, so that a screen reader reads one name and not the whole card. */
function TitleLink({ href, children }: { readonly href: string; readonly children: string }) {
  return (
    <a {...useAddress(href)} {...partAttributes(card, "link")}>
      {children}
    </a>
  );
}
