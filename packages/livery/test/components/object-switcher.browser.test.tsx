import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { useEffect } from "react";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";
import { composingFlaws } from "../shared/input-method.tsx";

type Entries = readonly Readonly<Record<string, unknown>>[];
type Pick = (id: unknown) => void;

const Right = withProps("ObjectSwitcher", () => ({}));
const entries = () => document.querySelectorAll<HTMLElement>('[role="option"]');

const withEntries = (change: (entry: Entries[number]) => object) =>
  withProps("ObjectSwitcher", ({ items }) => ({
    items: (items as Entries).map((entry) => ({ ...entry, ...change(entry) })),
  }));

/** The right one, on a page where something happens before a key gets to it. */
const where = (listener: (event: KeyboardEvent) => void) =>
  // biome-ignore lint/correctness/noComponentHookFactories: called at module level only
  function Flawed(props: Readonly<Record<string, unknown>>) {
    useEffect(() => {
      document.addEventListener("keydown", listener, { capture: true });
      return () => document.removeEventListener("keydown", listener, { capture: true });
    }, []);
    return <Right {...props} />;
  };

noticesFlaws(suites.objectSwitcher, {
  semantics: {
    "it says only which one it is": {
      component: meddled("ObjectSwitcher", (root) => root.setAttribute("aria-label", "Acme")),
      because: "accessible name",
    },
  },
  unnamed: {
    "it forgets one that it does not know": {
      component: withProps("ObjectSwitcher", ({ value }) => ({
        value: value === "hooli" ? null : value,
      })),
      because: "not in the list",
    },
    "it does not say that it is loading": {
      component: withProps("ObjectSwitcher", () => ({ busy: false })),
      because: "aria-busy",
    },
  },
  pick: {
    "Down does nothing": {
      component: where((event) => event.key === "ArrowDown" && event.stopPropagation()),
      because: "after Down and Enter",
    },
  },
  press: {
    "a press on the current one counts": {
      component: function Flawed(props) {
        const { onValueChange } = props;
        useEffect(() => {
          const listen = ({ target }: MouseEvent) => {
            const pressed = (target as Element).closest('[role="option"]');
            if (pressed && pressed === entries()[0]) (onValueChange as Pick)("acme");
          };
          document.addEventListener("click", listen, { capture: true });
          return () => document.removeEventListener("click", listen, { capture: true });
        }, [onValueChange]);
        return <Right {...props} />;
      },
      because: "a press on the current one",
    },
    "all can be picked": {
      component: withEntries(() => ({ disabled: false })),
      because: "not available",
    },
  },
  controlled: {
    "it keeps the choice itself": {
      component: withProps("ObjectSwitcher", ({ value }) => ({
        defaultValue: value,
        value: undefined,
      })),
      because: "shown after a press",
    },
  },
  find: {
    "it does not know other words": {
      component: withEntries(() => ({ keywords: undefined })),
      because: "typed: “YUSAN”",
    },
  },
  space: {
    "Space picks": {
      component: where(({ key }) => {
        if (key === " ") entries()[0]?.click();
      }),
      because: "calls after Space",
    },
  },
  composing: composingFlaws("ObjectSwitcher", () => entries()[0]?.click()),
  link: {
    "it is not a link": {
      component: withEntries(() => ({ href: undefined })),
      because: "element",
    },
  },
  actions: {
    "Tab does not get there": {
      component: where((event) => event.key === "Tab" && event.preventDefault()),
      because: "focus after Tab",
    },
  },
  many: {
    "it knows only the first ones": {
      component: withProps("ObjectSwitcher", ({ items }) => ({
        items: (items as Entries).slice(0, 100),
      })),
      because: "shown",
    },
  },
});
