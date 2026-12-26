import type {
  ComponentDefinition,
  Functions,
  Implementation,
  TerminalSettings,
} from "@openlinkos/livery-spec";
import { partSelector } from "@openlinkos/livery-spec";
import { type ComponentType, createElement, type ReactElement } from "react";
import { page, userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-react";
import type { ConformanceTarget, Wrapped } from "./target.ts";

/** The props of any component. With `unknown` an interface such as `DialogProps` would not fit. */
// biome-ignore lint/suspicious/noExplicitAny: see above
export type AnyProps = Readonly<Record<string, any>>;

/** What stands around the component that is tested. It gets the components and functions under test. */
export type Around = (
  element: ReactElement,
  components: Implementation,
  functions: Functions,
) => ReactElement;

/** Marks what a check has put on the page. */
export const stageName = "data-conformance-stage";

/** The narrowest window, in CSS pixels (WCAG 1.4.10). */
export const narrowWindow = 320;

export interface MountOptions {
  readonly around?: Around | undefined;
  /** A window of 320 pixels, where WCAG wants everything to work without scrolling sideways. */
  readonly narrow?: boolean;
  /** What the person has chosen for terminals. */
  readonly terminal?: TerminalSettings | undefined;
}

/**
 * Renders one component on an otherwise empty page, with room around it for a focus ring. The props
 * are not typed, because checks also pass what the interface does not allow.
 */
export async function mount(
  target: ConformanceTarget,
  name: string,
  props: AnyProps,
  { around, narrow = false, terminal: first }: MountOptions = {},
): Promise<{
  update(props: AnyProps, terminal?: TerminalSettings): Promise<void>;
  remove(): Promise<void>;
}> {
  await cleanup();
  const width = narrow ? narrowWindow : 1280;
  if (window.innerWidth !== width) await page.viewport(width, 800);
  const { components, functions } = target;
  const component = (components as unknown as Record<string, ComponentType<AnyProps>>)[name];
  if (!component) throw new Error(`${target.name} has no component "${name}"`);
  const stage = (content: ReactElement | null, terminal = first) => {
    const element = createElement(
      "div",
      { [stageName]: "", style: { boxSizing: "border-box", maxInlineSize: 672, padding: 16 } },
      content,
    );
    return target.wrapper
      ? createElement(target.wrapper, { terminal } as Wrapped, element)
      : element;
  };
  const tree = (current: AnyProps, terminal?: TerminalSettings) => {
    const element = createElement(component, current);
    return stage(around ? around(element, components, functions) : element, terminal);
  };
  const { rerender } = await render(tree(props));
  return {
    update: (next, terminal) => rerender(tree(next, terminal)),
    remove: () => rerender(stage(null)),
  };
}

/**
 * What is only seen until it has left. For a person who reads or presses it is gone already, and so
 * it is for every check but those about movement.
 */
export const isLeaving = "[data-ending-style][inert]";

/** Elements that a check has looked for itself, without those that are only leaving. */
export const there = <Found extends Element>(found: Iterable<Found>): Found[] =>
  [...found].filter((element) => element.closest(isLeaving) === null);

/** Finds parts anywhere in the document, because overlays leave their parent. */
export function findParts<Definition extends ComponentDefinition>(
  definition: Definition,
  part: keyof Definition["parts"] & string,
): HTMLElement[] {
  return there(document.querySelectorAll<HTMLElement>(partSelector(definition, part)));
}

export function getPart<Definition extends ComponentDefinition>(
  definition: Definition,
  part: keyof Definition["parts"] & string,
): HTMLElement {
  const [element] = findParts(definition, part);
  if (!element) throw new Error(`${definition.name} has no part "${part}"`);
  return element;
}

/** Waits until the browser has drawn, with everything that moves at its end. */
export async function settled(): Promise<void> {
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  await frame();
  await frame();
  // The end of one movement can start another, but not for ever.
  for (let round = 0; round < 5; round++) {
    const moving = document.getAnimations().filter((animation) => !repeats(animation));
    if (moving.length === 0) return;
    for (const animation of moving) animation.finish();
    await frame();
  }
}

const repeats = (animation: Animation) =>
  animation.effect?.getComputedTiming().endTime === Infinity;

/** Runs the callback without anything that moves: what ends has ended, and what repeats stands still. */
export async function withoutMovement<Result>(callback: () => Promise<Result>): Promise<Result> {
  if (document.getAnimations().some((animation) => !repeats(animation))) await settled();
  const taken = document.getAnimations().filter(repeats);
  for (const animation of taken) animation.cancel();
  try {
    return await callback();
  } finally {
    for (const animation of taken) animation.play();
  }
}

/** Stops what repeats at its beginning, where it stands at the same place every time. */
export function atRest(): void {
  for (const animation of document.getAnimations()) {
    if (!repeats(animation)) continue;
    animation.pause();
    animation.currentTime = 0;
  }
}

/** Focuses an element the way the keyboard does, so that the browser shows it. */
export async function focusByKeyboard(element: HTMLElement): Promise<void> {
  await userEvent.keyboard("{Shift}");
  element.focus();
  if (!element.matches(":focus-visible")) {
    throw new Error("it does not take the focus from the keyboard");
  }
}

const settings = {
  mode: ["light", "dark"],
  density: ["comfortable", "compact"],
} as const;

/** Runs the callback once for each mode or density of the document, then restores the document. */
export async function inEach<Setting extends keyof typeof settings>(
  setting: Setting,
  callback: (value: (typeof settings)[Setting][number]) => Promise<void>,
): Promise<void> {
  const { dataset } = document.documentElement;
  const before = dataset[setting];
  try {
    for (const value of settings[setting]) {
      dataset[setting] = value;
      // The colours of one mode can turn slowly into those of the other.
      await settled();
      await callback(value);
    }
  } finally {
    if (before === undefined) delete dataset[setting];
    else dataset[setting] = before;
  }
}
