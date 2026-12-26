"use client";

import { Avatar } from "@base-ui/react/avatar";
import {
  type IdentityProps,
  identity,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import type { ReactNode } from "react";
import { HiddenText, useArrange, useLivery, useMessages } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";
import { Link } from "../link/Link.tsx";
import { initialsOf } from "./initials.ts";

export function Identity(props: IdentityProps) {
  const { label, kind, description, picture, icon, href, markOnly, ref } = withDefaults(
    identity,
    props,
  );
  const message = useMessages(identity);
  const arrange = useArrange(identity);

  const linked = (content: ReactNode) =>
    href === undefined ? (
      content
    ) : (
      <Link href={href} emphasis="quiet">
        {content}
      </Link>
    );
  // What the mark says stands outside of the link, so that the link has the name and nothing else.
  const said = kind === "agent" || kind === "machine" ? message(kind) : undefined;
  const mark = (
    <Avatar.Root {...partAttributes(identity, "mark")} aria-hidden="true">
      {picture && <Avatar.Image {...partAttributes(identity, "picture")} src={picture} alt="" />}
      {kind !== "nobody" && (
        <Avatar.Fallback>
          <Sign kind={kind} icon={icon} label={label} />
        </Avatar.Fallback>
      )}
    </Avatar.Root>
  );
  return (
    <span {...rootAttributes(identity, { kind, collapsed: markOnly })} ref={ref}>
      {said && <HiddenText>{said} </HiddenText>}
      {arrange("root", {
        mark: markOnly
          ? linked(
              <>
                {mark}
                <HiddenText>{label}</HiddenText>
              </>,
            )
          : mark,
        words: !markOnly && (
          <span {...partAttributes(identity, "words")}>
            {arrange("words", {
              label: <span {...partAttributes(identity, "label")}>{linked(label)}</span>,
              description: description && (
                <span {...partAttributes(identity, "description")}>{description}</span>
              ),
            })}
          </span>
        ),
      })}
    </span>
  );
}

/** What the mark is without a picture. */
function Sign({ kind, icon, label }: Pick<IdentityProps, "icon" | "label"> & { kind: string }) {
  const { locale } = useLivery();
  if (kind === "agent" || kind === "machine") return <Icon name={kind} />;
  if (kind === "thing" && icon) return <Icon name={icon} />;
  return initialsOf(label, locale) || <Icon name="person" />;
}
