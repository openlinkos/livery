import type { ComponentDefinition } from "@openlinkos/livery-spec";
import { callout, emptyState, partSelector } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { type AnyProps, findParts, focusByKeyboard, getPart, mount, settled } from "../mount.ts";
import { recorder, type Scenario } from "../suite.ts";
import type { Check } from "../target.ts";
import { poll } from "../wait.ts";

/** The button that turns the table on and off: the last one above the plot. */
const tableButton = (definition: ComponentDefinition) => {
  const button = getPart(definition, "head").querySelector<HTMLElement>("button:last-of-type");
  if (!button) throw new Error("there is no button for the table");
  return button;
};

const plotOf = (definition: ComponentDefinition) => getPart(definition, "plot");
const said = (definition: ComponentDefinition) =>
  (plotOf(definition).getAttribute("aria-valuetext") ?? "").replaceAll(/\s/g, " ");

/** How to get to the parts of a chart that no props bring about. `nothing` takes the figures away. */
export function chartReach(
  definition: ComponentDefinition,
  nothing: AnyProps,
): Readonly<Record<string, Scenario>> {
  return {
    tooltip: {
      act: async () => {
        await focusByKeyboard(plotOf(definition));
        await poll(() => findParts(definition, "tooltip").length).toBe(1);
      },
    },
    table: { act: () => userEvent.click(tableButton(definition)) },
    numeric: { act: () => userEvent.click(tableButton(definition)) },
    skeleton: { props: { ...nothing, busy: true } },
    notice: { props: { ...nothing, error: "The server did not answer.", onRetry: () => {} } },
    empty: { props: nothing },
  };
}

/** What every chart has to do, whatever it draws. */
export function chartChecks(
  definition: ComponentDefinition,
  example: {
    readonly base: AnyProps;
    /** The same chart without a single figure. */
    readonly empty: AnyProps;
    /** Pieces of what is read at the first and at the last entry. */
    readonly first: readonly string[];
    readonly last: readonly string[];
    /** The names of its series. */
    readonly names: readonly string[];
    /** How many entries can be read. */
    readonly length: number;
  },
): Readonly<Record<string, Omit<Check, "id">>> {
  const { name } = definition;
  const { base, first, last, names, length } = example;
  const root = () => getPart(definition, "root");
  const plot = () => plotOf(definition);
  const contains = (pieces: readonly string[], text: string, when: string) => {
    for (const piece of pieces) expect(text, when).toContain(piece);
  };
  return {
    semantics: {
      requires:
        "is a figure with a name, a plot with the same name, and a text that says what it shows",
      async run(target) {
        await mount(target, name, base);
        expect(root()).toHaveRole("figure");
        expect(root()).toHaveAccessibleName(String(base.label));
        expect(plot()).toHaveAccessibleName(String(base.label));
        const generated = document.getElementById(plot().getAttribute("aria-describedby") ?? "");
        expect(generated?.textContent ?? "", "text made from the figures").toMatch(/\d/);
        await mount(target, name, { ...base, description: "All is well." });
        expect(plot()).toHaveAccessibleDescription("All is well.");
      },
    },
    keyboard: {
      requires: "is one stop for Tab, and reads its entries with the arrows, Home, End and Page",
      async run(target) {
        await mount(target, name, base);
        await settled();
        await userEvent.tab();
        await userEvent.tab();
        expect(document.activeElement, "focus after the button").toBe(plot());
        contains(last, said(definition), "at first");
        await userEvent.keyboard("{Home}");
        contains(first, said(definition), "after Home");
        await userEvent.keyboard("{ArrowLeft}");
        contains(first, said(definition), "before the first");
        for (let step = 1; step < length; step++) await userEvent.keyboard("{ArrowRight}");
        contains(last, said(definition), "after the arrows");
        await userEvent.keyboard("{PageUp}");
        expect(said(definition), "after Page Up").not.toContain(last[0]);
        await userEvent.keyboard("{End}");
        contains(last, said(definition), "after End");
        expect(plot().getAttribute("aria-valuenow"), "aria-valuenow").toBe(String(length - 1));
        await userEvent.tab();
        expect(document.activeElement, "focus after another Tab").not.toBe(plot());
      },
    },
    tooltip: {
      requires: "shows to the eye what it says at the cursor, and hides it with Escape",
      async run(target) {
        await mount(target, name, base);
        await settled();
        await focusByKeyboard(plot());
        const tips = () => findParts(definition, "tooltip");
        await poll(() => tips().length, { message: "tooltips with the focus" }).toBe(1);
        const text = (tips()[0]?.textContent ?? "").replaceAll(/\s/g, " ");
        contains(last, text, "tooltip");
        expect(getPart(definition, "tooltip").getAttribute("aria-hidden"), "said once").toBe(
          "true",
        );
        await userEvent.keyboard("{Escape}");
        await poll(() => tips().length, { message: "tooltips after Escape" }).toBe(0);
        await userEvent.keyboard("{Home}");
        await poll(() => tips().length, { message: "tooltips after the next key" }).toBe(1);
        plot().blur();
        await poll(() => tips().length, { message: "tooltips without the focus" }).toBe(0);
        // Also when a pointer brought it, and the focus is elsewhere.
        await userEvent.hover(plot());
        await poll(() => tips().length, { message: "tooltips under the pointer" }).toBe(1);
        await userEvent.keyboard("{Escape}");
        await poll(() => tips().length, { message: "tooltips after Escape" }).toBe(0);
      },
    },
    legend: {
      requires: "names its series in text beside their colours",
      async run(target) {
        await mount(target, name, base);
        const shown = getPart(definition, "legend").textContent ?? "";
        contains(names, shown, "legend");
        const colours = findParts(definition, "swatch").map(
          (swatch) => getComputedStyle(swatch).backgroundColor,
        );
        expect(new Set(colours).size, "colours that differ").toBe(names.length);
      },
    },
    table: {
      requires: "shows all values as a table that the keyboard can reach and scroll",
      async run(target) {
        await mount(target, name, base);
        await settled();
        const button = tableButton(definition);
        expect(button.getAttribute("aria-pressed")).toBe("false");
        await userEvent.click(button);
        expect(document.activeElement, "focus after the press").toBe(button);
        expect(button.getAttribute("aria-pressed")).toBe("true");
        expect(plot().checkVisibility(), "the plot is seen").toBe(false);
        const table = getPart(definition, "table");
        expect(table.tabIndex, "tabindex of the table").toBe(0);
        expect(table).toHaveAccessibleName(String(base.label));
        expect(findParts(definition, "row"), "rows").toHaveLength(length);
        contains([...first, ...last], table.textContent?.replaceAll(/\s/g, " ") ?? "", "table");
        for (const row of findParts(definition, "row")) {
          expect(row.querySelector('th[scope="row"]'), "head of a row").not.toBeNull();
        }
        await userEvent.click(button);
        expect(plot().checkVisibility(), "the plot is seen again").toBe(true);
      },
    },
    nothing: {
      requires: "says that there is nothing to show, in the words of the project when it has some",
      async run(target) {
        await mount(target, name, example.empty);
        expect(findParts(definition, "plot"), "plots").toHaveLength(0);
        expect(getPart(emptyState, "root").textContent).toMatch(/\w+ \w+/);
        await mount(target, name, { ...example.empty, empty: "The first check runs soon." });
        expect(getPart(emptyState, "root").textContent).toContain("The first check runs soon.");
        await mount(target, name, { ...example.empty, busy: true });
        expect(findParts(emptyState, "root"), "words while loading").toHaveLength(0);
      },
    },
    loading: {
      requires: "keeps the old figures while new ones are loaded, and says that they are loaded",
      async run(target) {
        const { update } = await mount(target, name, base);
        await settled();
        await focusByKeyboard(plot());
        await update({ ...base, busy: true });
        await settled();
        expect(root().getAttribute("aria-busy")).toBe("true");
        expect(findParts(definition, "plot"), "old figures").toHaveLength(1);
        expect(document.activeElement, "focus").toBe(plot());
        contains(last, said(definition), "while loading");
      },
    },
    failure: {
      requires:
        "says what went wrong, keeps the old figures below it, and loads again on request without losing the focus",
      async run(target) {
        const retries = recorder();
        const failed = { ...base, error: "The server did not answer.", onRetry: retries.call };
        const { update } = await mount(target, name, failed);
        await settled();
        const problem = getPart(callout, "root");
        expect(problem.textContent).toContain("The server did not answer.");
        expect(problem).toHaveRole("alert");
        expect(findParts(definition, "plot"), "old figures").toHaveLength(1);
        const button = problem.querySelector("button");
        if (!button) throw new Error("there is no button to try again");
        button.focus();
        await userEvent.keyboard("{Enter}");
        expect(retries.count, "calls of onRetry").toBe(1);
        await update(base);
        await settled();
        expect(findParts(callout, "root"), "problems after it worked").toHaveLength(0);
        const focused = document.activeElement?.closest(partSelector(definition, "root"));
        expect(focused, "the chart that holds the focus").toBe(root());
      },
    },
  };
}
