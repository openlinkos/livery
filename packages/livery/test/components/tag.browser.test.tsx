import "@openlinkos/livery/base.css";
import { Tag } from "@openlinkos/livery";
import { suites } from "@openlinkos/livery-conformance";
import type { TagProps } from "@openlinkos/livery-spec";
import { type ComponentType, useEffect } from "react";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

type AnyComponent = ComponentType<Readonly<Record<string, unknown>>>;

/** The right tag, but the focus is lost with it. */
function LosesTheFocus(props: TagProps) {
  useEffect(
    () => () => {
      setTimeout(() => (document.activeElement as HTMLElement | null)?.blur());
    },
    [],
  );
  return <Tag {...props} />;
}

noticesFlaws(suites.tag, {
  remove: {
    "it always has a button": {
      component: withProps("Tag", ({ onRemove }) => ({ onRemove: onRemove ?? (() => {}) })),
      because: "button without onRemove",
    },
    "it never has a button": {
      component: withProps("Tag", () => ({ onRemove: undefined })),
      because: "no button",
    },
    "the button does not say what it takes off": {
      component: meddled("Tag", (root) =>
        root.querySelector("button")?.setAttribute("aria-label", "Remove"),
      ),
      because: "accessible name",
    },
    "it gives the event": {
      component: withProps("Tag", ({ onRemove }) => ({
        onRemove: onRemove && (() => (onRemove as (value: unknown) => void)("event")),
      })),
      because: "what it gives",
    },
  },
  next: {
    "the focus is lost": {
      component: LosesTheFocus as unknown as AnyComponent,
      because: 'focus after taking off "b"',
    },
  },
  text: {
    "it reads what it is": {
      component: meddled("Tag", (root) => root.prepend("Tag: ")),
      because: "production",
    },
  },
});
