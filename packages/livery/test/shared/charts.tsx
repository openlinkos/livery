import { implementation } from "@openlinkos/livery";
import { type ComponentType, useEffect } from "react";
import { type Flaw, meddled, withProps } from "../flaws.tsx";

type AnyProps = Readonly<Record<string, unknown>>;

/** Lets no event of a kind reach the inside of a component. */
export function deaf(
  name: Parameters<typeof meddled>[0],
  type: string,
  wanted: (event: Event) => boolean = () => true,
) {
  return meddled(name, (root) => {
    const stop = (event: Event) => {
      if (wanted(event)) event.stopPropagation();
    };
    root.addEventListener(type, stop, { capture: true });
  });
}

const slider = '[role="slider"]';

/** The flaws for `chartChecks`, which all charts share. */
export function chartFlaws(
  name: "LineChart" | "BarChart",
  {
    keepOnlyLast,
    nothing,
  }: { readonly keepOnlyLast: (props: AnyProps) => AnyProps; readonly nothing: AnyProps },
) {
  const without = (key: string) =>
    deaf(name, "keydown", (event) => (event as KeyboardEvent).key === key);
  const Emptied: ComponentType<AnyProps> = withProps(name, ({ busy }) => (busy ? nothing : {}));
  return {
    semantics: {
      "it has no text for what it shows": {
        component: meddled(name, (root) =>
          root.querySelector(slider)?.removeAttribute("aria-describedby"),
        ),
        because: "text made from the figures",
      },
      "it says nothing of its own": {
        component: withProps(name, () => ({ description: undefined })),
        because: "description",
      },
    },
    keyboard: {
      "it reads only the last entry": {
        component: withProps(name, keepOnlyLast),
        because: "after Home",
      },
      "the arrows do nothing": { component: without("ArrowRight"), because: "arrows" },
      "Page Up does nothing": { component: without("PageUp"), because: "Page Up" },
    },
    tooltip: {
      "it does not close with Escape": {
        component: deafToEscape(name),
        because: "tooltips after Escape",
      },
    },
    legend: {
      "it shows colours without names": {
        component: meddled(name, (root) => {
          for (const words of root.querySelectorAll("li > :last-child")) words.textContent = "";
        }),
        because: "legend",
      },
    },
    table: {
      "it has only some of the values": {
        component: withProps(name, keepOnlyLast),
        because: "rows",
      },
      "the keyboard cannot reach it": {
        component: meddled(name, (root) => {
          new MutationObserver(() => {
            root.querySelector("section")?.setAttribute("tabindex", "-1");
          }).observe(root, { childList: true });
        }),
        because: "tabindex of the table",
      },
    },
    nothing: {
      "it does not take the words of the project": {
        component: withProps(name, () => ({ empty: undefined })),
        because: "The first check runs soon.",
      },
      "it says so before it is loaded": {
        component: withProps(name, () => ({ busy: false })),
        because: "words while loading",
      },
    },
    loading: {
      "it throws the old figures away": { component: Emptied, because: "old figures" },
      "it does not say so": {
        component: meddled(name, (root) => root.removeAttribute("aria-busy")),
        because: "to be",
      },
    },
    failure: {
      "it throws the old figures away": {
        component: withProps(name, ({ error }) => (error ? nothing : {})),
        because: "Callout has no part",
      },
      "it cannot be tried again": {
        component: withProps(name, () => ({ onRetry: undefined })),
        because: "no button",
      },
    },
  } as const satisfies Record<string, Record<string, Flaw>>;
}

/** Lets Escape reach nobody while the chart is there. */
function deafToEscape(name: "LineChart" | "BarChart") {
  const Right = implementation[name] as ComponentType<AnyProps>;
  // biome-ignore lint/correctness/noComponentHookFactories: called at module level only
  return function Flawed(props: AnyProps) {
    useEffect(() => {
      const stop = (event: KeyboardEvent) => {
        if (event.key === "Escape") event.stopPropagation();
      };
      document.addEventListener("keydown", stop, { capture: true });
      return () => document.removeEventListener("keydown", stop, { capture: true });
    }, []);
    return <Right {...props} />;
  };
}
