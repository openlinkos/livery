import { implementation, LiveryProvider } from "@openlinkos/livery";
import {
  type ComponentSuite,
  type ConformanceTarget,
  checkLimit,
  inTurn,
} from "@openlinkos/livery-conformance";
import type { ComponentName } from "@openlinkos/livery-spec";
import {
  type ComponentType,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { expect, test } from "vitest";
import { base } from "./base.tsx";

type AnyProps = Readonly<Record<string, unknown>>;
// biome-ignore lint/suspicious/noExplicitAny: with `unknown` the props of a component would not fit
type GivenProps = Readonly<Record<string, any>>;

/** A component with a flaw, made from the right one. */
export interface Flaw {
  readonly component: ComponentType<GivenProps>;
  /** A piece of the failure that shows it was for this reason. */
  readonly because: string;
  /** Functions with the flaw, for a component that is called and not only drawn. */
  readonly functions?: Partial<ConformanceTarget["functions"]>;
  /** What goes around it instead of the provider. */
  readonly wrapper?: ConformanceTarget["wrapper"];
}

/**
 * Proves the checks that a component has of its own: each one notices the flaws listed for it. That
 * the right component passes is shown by the generated files that run the suite.
 */
export function noticesFlaws(
  suite: ComponentSuite,
  flaws: Readonly<Record<string, Readonly<Record<string, Flaw>>>>,
): void {
  const { name } = suite.definition;

  test(`every check of ${name} has flaws to notice`, () => {
    const keys = suite.checks.map(({ id }) => id.replace(`${name}/`, ""));
    expect(Object.keys(flaws).sort()).toEqual(keys.sort());
  });

  for (const check of suite.checks) {
    const cases = Object.entries(flaws[check.id.replace(`${name}/`, "")] ?? {});
    test.each(cases)(
      `${check.id} notices: %s`,
      async (_, { component, because, functions, wrapper }) => {
        const target: ConformanceTarget = {
          ...base,
          name: "a flawed component",
          components: { ...implementation, [name]: component },
          functions: { ...base.functions, ...functions },
          ...(wrapper && { wrapper }),
        };
        await expect(inTurn(() => check.run(target))).rejects.toThrow(because);
      },
      // It is the same check, so it may take as long.
      checkLimit,
    );
  }
}

const Unmoved = ({ children }: { readonly children: ReactNode }) => (
  <LiveryProvider motion="none">{children}</LiveryProvider>
);

/** The right component where nothing says that something moves. */
export const unmoved = (name: ComponentName, because: string) => ({
  "nothing is marked": {
    component: implementation[name] as ComponentType<GivenProps>,
    wrapper: Unmoved,
    because,
  },
});

/** The right component, with other props than it was given. */
export function withProps(name: ComponentName, change: (props: AnyProps) => AnyProps) {
  const Right = implementation[name] as ComponentType<AnyProps>;
  // biome-ignore lint/correctness/noComponentHookFactories: called at module level only
  return function Flawed(props: AnyProps) {
    return <Right {...props} {...change(props)} />;
  };
}

/** The right component, with something done to the element of its `ref` after every render. */
export function meddled<Target extends Element = HTMLElement>(
  name: ComponentName,
  meddle: (element: Target, props: AnyProps) => void,
) {
  const Right = implementation[name] as ComponentType<AnyProps>;
  // biome-ignore lint/correctness/noComponentHookFactories: called at module level only
  return function Flawed(props: AnyProps) {
    const ref = useRef<Target>(null);
    useLayoutEffect(() => {
      if (ref.current) meddle(ref.current, props);
    });
    return <Right {...props} ref={ref} />;
  };
}

/**
 * Like `meddled`, once, when the element of the `ref` appears: for what is not there at first. A
 * function that `meddle` returns is called when the element goes.
 */
export function onceOpen<Target extends Element = HTMLElement>(
  name: ComponentName,
  meddle: (element: Target, props: AnyProps) => unknown,
): ComponentType<AnyProps> {
  const Right = implementation[name] as ComponentType<AnyProps>;
  // biome-ignore lint/correctness/noComponentHookFactories: called at module level only
  return function Flawed(props) {
    const latest = useRef(props);
    useLayoutEffect(() => {
      latest.current = props;
    });
    const ref = useCallback((element: Target | null) => {
      const clean = element && meddle(element, latest.current);
      return typeof clean === "function" ? () => void clean() : undefined;
    }, []);
    return <Right {...props} ref={ref} />;
  };
}

/**
 * Like `onceOpen`, and again whenever something on the page changes: for what the component sets
 * later or puts right again, and for parts that come and go.
 */
export function spoiled<Target extends Element = HTMLElement>(
  name: ComponentName,
  spoil: (element: Target, props: AnyProps) => void,
): ComponentType<AnyProps> {
  return onceOpen<Target>(name, (element, props) =>
    always(document.body, () => {
      if (element.isConnected) spoil(element, props);
    }),
  );
}

/** Does something now, and again whenever anything else changes in the element. */
export function always(root: HTMLElement, meddle: () => void): () => void {
  const observer = new MutationObserver(() => {
    meddle();
    // What it has just done itself is no reason to do it again.
    observer.takeRecords();
  });
  meddle();
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });
  return () => observer.disconnect();
}

/** The right component beside something else that goes on in the document while it is there. */
export function beside(
  name: ComponentName,
  effect: (props: AnyProps) => (() => void) | undefined,
): ComponentType<AnyProps> {
  const Right = implementation[name] as ComponentType<AnyProps>;
  // biome-ignore lint/correctness/noComponentHookFactories: called at module level only
  return function Flawed(props) {
    useEffect(() => effect(props));
    return <Right {...props} />;
  };
}

/** Changes an attribute only when it is another, so that observers of each other come to an end. */
export function set(element: Element | null | undefined, attribute: string, value: string | null) {
  if (!element || element.getAttribute(attribute) === value) return;
  if (value === null) element.removeAttribute(attribute);
  else element.setAttribute(attribute, value);
}

/** The flaws for `pressChecks`, which all components that are buttons share. */
export function pressFlaws(name: "Button" | "IconButton") {
  return {
    semantics: {
      "it sends forms": {
        component: meddled(name, (root) => root.setAttribute("type", "submit")),
        because: "submit",
      },
      "it has another name": {
        component: meddled(name, (root) => root.setAttribute("aria-label", "Other")),
        because: "accessible name",
      },
    },
    pressing: unmoved(name, "data-pressing"),
    press: {
      "Enter does nothing": {
        component: meddled(name, (root) => {
          root.onkeydown = (event) => event.key === "Enter" && event.preventDefault();
        }),
        because: "after Enter",
      },
      "a click counts twice": {
        component: withProps(name, ({ onPress }) => ({
          onPress: () => {
            (onPress as () => void)();
            (onPress as () => void)();
          },
        })),
        because: "after Enter",
      },
      "it gives the event": {
        component: withProps(name, ({ onPress }) => ({
          onPress: () => (onPress as (value: unknown) => void)("event"),
        })),
        because: "what it gives",
      },
    },
    disabled: {
      "it can still be pressed": {
        component: withProps(name, () => ({ disabled: false })),
        because: "disabled",
      },
    },
    busy: {
      "it loses the focus": {
        component: meddled<HTMLButtonElement>(name, (root, { busy }) => {
          root.disabled = Boolean(busy);
        }),
        because: "focus",
      },
      "it can be pressed again": {
        component: withProps(name, () => ({ busy: false })),
        because: "aria-busy",
      },
      "it does not say so": {
        component: meddled(name, (root) => root.removeAttribute("aria-busy")),
        because: "aria-busy",
      },
    },
    address: {
      "it is still a button": {
        component: withProps(name, () => ({ href: undefined })),
        because: "link",
      },
      "it leads somewhere while disabled": {
        component: meddled(name, (root, { href }) => root.setAttribute("href", String(href))),
        because: "disabled",
      },
    },
  } as const satisfies Record<string, Record<string, Flaw>>;
}
