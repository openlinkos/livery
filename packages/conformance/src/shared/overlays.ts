import type { ComponentDefinition, Implementation } from "@openlinkos/livery-spec";
import {
  type ComponentType,
  createElement,
  Fragment,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
  useState,
} from "react";
import { expect } from "vitest";
import { page, userEvent } from "vitest/browser";
import { type AnyProps, findParts, getPart, mount, settled } from "../mount.ts";
import { type Base, recorder } from "../suite.ts";
import type { Check, ConformanceTarget } from "../target.ts";
import { poll } from "../wait.ts";
import { placesIn, things } from "./boxes.ts";

/** What the suites of everything that opens above the page share. */

/** An element of a component under test. TypeScript checks the content like every other prop. */
export function element<Props extends object>(
  component: ComponentType<Props>,
  props: Props,
): ReactElement {
  return createElement(component, props);
}

export function opener({ Button }: Implementation, words = "Open it"): ReactElement {
  return element(Button, { children: words });
}

/** A field with this label, and a text input in it. */
export function labelled({ Field, TextInput }: Implementation, label: string): ReactElement {
  return element(Field, { label, children: element(TextInput, {}) });
}

/** Content that no window is high enough for. */
export function tall(): ReactElement {
  return createElement("div", { style: { blockSize: 3000 } }, "A long text.");
}

/** The least props of a suite, open. */
function openProps(base: Base, target: ConformanceTarget) {
  return { ...(typeof base === "function" ? base(target.components) : base), defaultOpen: true };
}

/** The button with these words, wherever it is on the page. */
export function buttonNamed(name: string): HTMLElement {
  const found = page.getByRole("button", { name, exact: true, includeHidden: true }).elements();
  if (!found[0]) throw new Error(`there is no button “${name}”`);
  return found[0] as HTMLElement;
}

/** What will be so in a moment. Everything that opens takes a few frames. */
export function eventually<Value>(
  get: () => Value | Promise<Value>,
  message: string,
  turns = 20,
): ReturnType<typeof expect.poll<Value>> {
  return poll(get, { message, turns });
}

/** Waits until it is open and stands still. */
export async function opened(definition: ComponentDefinition): Promise<HTMLElement> {
  await eventually(() => findParts(definition, "root").length, "parts that are open").toBe(1);
  await settled();
  return getPart(definition, "root");
}

/** Waits until it is closed and gone, and the focus is back. */
export async function closed(definition: ComponentDefinition): Promise<void> {
  await eventually(async () => {
    await settled();
    return findParts(definition, "root").length;
  }, "parts that are open").toBe(0);
  await settled();
}

/** Whether the focus is on this or on something in it. */
export function hasFocus(root: Element): boolean {
  return root.contains(document.activeElement);
}

/** The words of the element that has the focus, for messages. */
export function focused(): string {
  const { activeElement } = document;
  return activeElement?.getAttribute("aria-label") ?? activeElement?.textContent ?? "nothing";
}

interface DialogLike {
  readonly base: Base;
  readonly role: "dialog" | "alertdialog";
  readonly title: string;
}

/** What a dialog, a question and a drawer have in common. */
export function dialogChecks(
  definition: ComponentDefinition,
  { base, role, title }: DialogLike,
): Readonly<Record<string, Omit<Check, "id">>> {
  const { name } = definition;
  const props = (target: ConformanceTarget, more: object) => ({
    ...openProps(base, target),
    defaultOpen: false,
    ...more,
  });
  return {
    semantics: {
      requires: `is a ${role} with its title as the name and its description read with it`,
      async run(target) {
        const description = "It is on all the machines.";
        await mount(target, name, props(target, { defaultOpen: true, description }));
        const root = await opened(definition);
        expect(root).toHaveRole(role);
        expect(root).toHaveAccessibleName(title);
        expect(root).toHaveAccessibleDescription(expect.stringContaining(description));
        expect(getPart(definition, "title").tagName, "the title is a heading").toMatch(/^H\d$/);
      },
    },
    trigger: {
      requires:
        "is opened by its trigger, takes the focus, and gives it back when Escape closes it",
      async run(target) {
        const changes = recorder<boolean>();
        const trigger = opener(target.components);
        await mount(target, name, props(target, { trigger, onOpenChange: changes.call }));
        expect(findParts(definition, "root"), "closed at the start").toEqual([]);
        await userEvent.tab();
        await userEvent.keyboard("{Enter}");
        const root = await opened(definition);
        await eventually(() => hasFocus(root), "focus inside").toBe(true);
        await userEvent.keyboard("{Escape}");
        await closed(definition);
        await eventually(() => document.activeElement, "focus after it closed").toBe(
          buttonNamed("Open it"),
        );
        expect(changes.values, "what onOpenChange gave").toEqual([true, false]);
      },
    },
    controlled: {
      requires: "with `open`, is open when the project says so and not otherwise",
      async run(target) {
        const changes = recorder<boolean>();
        const wanted = (open: boolean) => props(target, { open, onOpenChange: changes.call });
        const { update } = await mount(target, name, wanted(true));
        await opened(definition);
        await userEvent.keyboard("{Escape}");
        await settled();
        expect(changes.values, "asked with Escape").toEqual([false]);
        expect(findParts(definition, "root").length, "still open").toBe(1);
        await update(wanted(false));
        await closed(definition);
        expect(changes.values, "not asked when the project closes it").toEqual([false]);
      },
    },
    leaving: {
      requires: "keeps its words while it leaves, when the project has dropped them",
      async run(target) {
        const { update } = await mount(target, name, props(target, { open: true }));
        await opened(definition);
        await update(props(target, { open: false, title: "Nothing", description: "Nothing" }));
        // A style without a movement at the end has nothing to show here.
        const [root] = findParts(definition, "root");
        if (root) expect(root.textContent, "the words while it leaves").not.toContain("Nothing");
      },
    },
    landing: {
      requires:
        "gives the focus to what stands where its trigger was when that is gone, or else to the main content",
      async run(target) {
        const next = createElement("p", { id: "next" }, "What follows");
        const trigger = opener(target.components);
        const wanted = (open: boolean, more = {}) => props(target, { open, ...more });
        for (const [follows, place] of [
          [undefined, "main"],
          [next, "#next"],
        ] as const) {
          const around = (tested: ReactElement) => createElement("main", null, tested, follows);
          const { update } = await mount(target, name, wanted(false, { trigger }), { around });
          buttonNamed("Open it").focus();
          await update(wanted(true, { trigger }));
          const root = await opened(definition);
          await eventually(() => hasFocus(root), "focus inside").toBe(true);
          await update(wanted(false));
          await closed(definition);
          const wantedPlace = document.querySelector(place);
          await eventually(() => document.activeElement, "what has the focus").toBe(wantedPlace);
        }
      },
    },
  };
}

/** For what blocks the page behind it. */
export function modalCheck(definition: ComponentDefinition, base: Base): Omit<Check, "id"> {
  return {
    requires: "keeps the focus inside and the page behind it out of reach",
    async run(target) {
      const around = (tested: ReactElement, components: Implementation) =>
        createElement("div", null, opener(components, "Behind it"), tested);
      await mount(target, definition.name, openProps(base, target), { around });
      const root = await opened(definition);
      await eventually(() => hasFocus(root), "focus inside").toBe(true);
      const behind = buttonNamed("Behind it");
      const hidden = behind.closest('[aria-hidden="true"], [inert]') !== null;
      expect(hidden || root.getAttribute("aria-modal") === "true", "the page is hidden").toBe(true);
      for (let step = 0; step < 8; step++) {
        await userEvent.tab({ shift: step > 3 });
        await settled();
        expect(hasFocus(root), `the focus stays inside, it is on “${focused()}”`).toBe(true);
      }
      const { x, y } = behind.getBoundingClientRect();
      expect(document.elementFromPoint(x + 1, y + 1), "what a press would hit").not.toBe(behind);
    },
  };
}

interface Asking {
  readonly base: Base;
  readonly question: ComponentDefinition;
}

/** For what may hold something that a person entered. */
export function changedCheck(
  definition: ComponentDefinition,
  { base, question }: Asking,
): Omit<Check, "id"> {
  return {
    requires: "while `changed`, asks before it closes, and closes only when that is confirmed",
    async run(target) {
      const changes = recorder<boolean>();
      await mount(target, definition.name, {
        ...openProps(base, target),
        changed: true,
        onOpenChange: changes.call,
      });
      const root = await opened(definition);
      const [action, cancel] = [0, 1].map(
        (index) => () =>
          getPart(question, "actions").querySelectorAll("button")[index] as HTMLElement,
      ) as [() => HTMLElement, () => HTMLElement];

      await userEvent.keyboard("{Escape}");
      await opened(question);
      expect(changes.values, "nothing closed yet").toEqual([]);
      await userEvent.click(cancel());
      await closed(question);
      expect(findParts(definition, "root").length, "still open").toBe(1);
      await eventually(() => hasFocus(root), "focus is back in it").toBe(true);

      await userEvent.click(getPart(definition, "close").querySelector("button") as HTMLElement);
      await opened(question);
      await userEvent.click(action());
      await closed(question);
      await closed(definition);
      expect(changes.values, "closed after the question").toEqual([false]);
    },
  };
}

/** For what holds a form that keeps its values itself. */
export function enteredCheck(
  definition: ComponentDefinition,
  { base, question }: Asking,
): Omit<Check, "id"> {
  return {
    requires:
      "asks before it closes over what was entered into the named fields of a form, unless that was sent or taken back",
    async run(target) {
      const { components } = target;
      const field = (label: string, control: ReactElement) =>
        element(components.Field, { label, children: control });
      const props = {
        ...openProps(base, target),
        children: element(components.Form, {
          children: createElement(
            Fragment,
            null,
            field("Name", element(components.TextInput, { name: "name" })),
            field(
              "Region",
              element(components.Select, {
                name: "region",
                defaultValue: "fra",
                items: [
                  { id: "fra", label: "Frankfurt" },
                  { id: "sin", label: "Singapore" },
                ],
              }),
            ),
          ),
        }),
        actions: element(components.Button, { submit: true, children: "Save" }),
      };
      const nameField = () =>
        getPart(definition, "content").querySelector<HTMLInputElement>("input[name=name]");
      const leave = () =>
        userEvent.click(getPart(definition, "close").querySelector("button") as HTMLElement);
      const start = async () => {
        await mount(target, definition.name, props);
        await opened(definition);
        await settled();
        nameField()?.focus();
      };

      await start();
      await userEvent.keyboard("a{Backspace}");
      await leave();
      await settled();
      expect(findParts(question, "root").length, "questions after nothing was entered").toBe(0);

      await start();
      await userEvent.keyboard("db-3");
      await leave();
      await eventually(() => findParts(question, "root").length, "questions after a name").toBe(1);

      await start();
      const picker = () => getPart(definition, "content").querySelector("[role=combobox]");
      await userEvent.click(picker() as HTMLElement);
      await eventually(() => picker()?.getAttribute("aria-expanded"), "the choices").toBe("true");
      await settled();
      await userEvent.keyboard("{ArrowDown}{Enter}");
      await eventually(() => picker()?.textContent, "the choice").toContain("Singapore");
      await settled();
      await leave();
      await eventually(() => findParts(question, "root").length, "questions after a choice").toBe(
        1,
      );

      await start();
      await userEvent.keyboard("db-3");
      await userEvent.click(buttonNamed("Save"));
      await leave();
      await settled();
      expect(findParts(question, "root").length, "questions after it was sent").toBe(0);
    },
  };
}

/** For what holds a form and the buttons that send it. */
export function submitCheck(definition: ComponentDefinition, base: Base): Omit<Check, "id"> {
  return {
    requires:
      "lets a button in `actions` send the form in the content, by a press and by Enter, and keeps that from a form around it",
    async run(target) {
      const { components } = target;
      const inner = recorder();
      const outer = recorder();
      const send = (event: SyntheticEvent) => {
        event.preventDefault();
        outer.call();
      };
      const around = (tested: ReactElement) => createElement("form", { onSubmit: send }, tested);
      const props = {
        ...openProps(base, target),
        // With two fields a browser sends the form for Enter only when it has a button.
        children: element(components.Form, {
          onSubmit: () => inner.call(),
          children: createElement(
            Fragment,
            null,
            labelled(components, "Name"),
            labelled(components, "Region"),
          ),
        }),
        actions: element(components.Button, { submit: true, children: "Add machine" }),
      };
      await mount(target, definition.name, props, { around });
      await opened(definition);
      await eventually(() => document.activeElement?.tagName, "focus in the first field").toBe(
        "INPUT",
      );
      await userEvent.keyboard("{Enter}");
      expect(inner.count, "sent with Enter").toBe(1);
      await userEvent.click(buttonNamed("Add machine"));
      expect(inner.count, "sent with the button").toBe(2);
      expect(outer.count, "sent to the form around it").toBe(0);

      const plain = createElement(
        "form",
        {
          onSubmit: (event: SyntheticEvent) => {
            event.preventDefault();
            inner.call();
          },
        },
        createElement("input", { "aria-label": "Name" }),
        createElement("input", { "aria-label": "Region" }),
      );
      await mount(target, definition.name, { ...props, children: plain });
      await opened(definition);
      await userEvent.click(buttonNamed("Add machine"));
      expect(inner.count, "a plain form sent with the button").toBe(3);
      await userEvent.click(document.querySelector("input") as HTMLElement);
      await userEvent.keyboard("{Enter}");
      expect(inner.count, "a plain form sent with Enter").toBe(4);
    },
  };
}

/** For what holds more than fits. */
export function scrollingCheck(definition: ComponentDefinition, base: Base): Omit<Check, "id"> {
  return {
    requires:
      "keeps the title and the buttons in view over long content, which the keyboard scrolls",
    async run(target) {
      const props = {
        ...openProps(base, target),
        children: tall(),
        actions: opener(target.components, "Accept"),
      };
      await mount(target, definition.name, props);
      await opened(definition);
      const content = getPart(definition, "content");
      for (const part of ["title", "actions"]) {
        const { top, bottom } = getPart(definition, part).getBoundingClientRect();
        expect(top >= 0 && bottom <= window.innerHeight, `"${part}" in view`).toBe(true);
      }
      for (let step = 0; step < 4 && document.activeElement !== content; step++) {
        await userEvent.tab();
      }
      expect(document.activeElement, "focus on the content").toBe(content);
      expect(content, "the content").toHaveAccessibleName();
      await userEvent.keyboard("{End}");
      await eventually(() => content.scrollTop, "scrolled to the end").toBeGreaterThan(1000);
    },
  };
}

/** For what holds more than one thing. */
export function distanceCheck(definition: ComponentDefinition, base: Base): Omit<Check, "id"> {
  return {
    requires: "keeps the same distance between all things in it",
    async run(target) {
      const block = { blockSize: 20 };
      const children = things(block, block, block);
      await mount(target, definition.name, { ...openProps(base, target), children });
      await opened(definition);
      const places = placesIn(getPart(definition, "content")).filter(({ height }) => height === 20);
      const [first, second, third] = places;
      const distance = (second?.top ?? 0) - (first?.bottom ?? 0);
      expect(distance, "distance").toBeGreaterThan(0);
      expect((third?.top ?? 0) - (second?.bottom ?? 0), "the next").toBeCloseTo(distance, 0);
    },
  };
}

interface LeavingProps {
  readonly components: Implementation;
  readonly children: (leave: () => void) => ReactNode;
}

/** Something between two buttons that goes away. */
function Leaving({ components, children }: LeavingProps) {
  const [there, setThere] = useState(true);
  return createElement(
    Fragment,
    null,
    opener(components, "Before"),
    there && children(() => setThere(false)),
    createElement("div", { id: "after" }, opener(components, "After")),
  );
}

/** For what stands in the page and goes away while the focus is in it. `button` makes it go. */
export function landingCheck(
  definition: ComponentDefinition,
  props: (leave: () => void) => AnyProps,
  button: () => HTMLElement,
): Omit<Check, "id"> {
  return {
    requires: "leaves the focus beside it when it goes, on nothing that can be pressed",
    async run(target) {
      const { name } = definition;
      await mount(
        target,
        name,
        props(() => {}),
        {
          around: (_, components) => {
            const component = components[name as keyof Implementation];
            return createElement(Leaving, {
              components,
              // biome-ignore lint/correctness/noChildrenProp: it is a function, given once
              children: (leave) => createElement(component as ComponentType, props(leave)),
            });
          },
        },
      );
      button().focus();
      await userEvent.keyboard("{Enter}");
      const after = document.querySelector("#after") as HTMLElement;
      await eventually(() => hasFocus(after), "the focus in what follows it").toBe(true);
      expect(document.activeElement, "the focus").not.toBe(buttonNamed("After"));
      await userEvent.tab();
      expect(document.activeElement, "the focus after Tab").toBe(buttonNamed("After"));
    },
  };
}
