import { type SelectProps, select } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { controlChecks, fieldStates } from "../shared/controls.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

const items = [
  { id: "eu", label: "Europe", description: "Frankfurt", icon: "location", group: "Near" },
  { id: "us", label: "America", description: "Virginia", icon: "location", group: "Far" },
  { id: "ap", label: "Asia", group: "Far", disabled: true },
  { id: "au", label: "Australia", group: "Far" },
] as const satisfies SelectProps["items"];

const base = { label: "Region", items };
const root = () => getPart(select, "root") as HTMLButtonElement;
/** The options that can be seen. The others may wait for the next time. */
const options = () => findParts(select, "option").filter((element) => element.checkVisibility());
const option = (label: string) => {
  const found = options().find((element) => element.textContent?.includes(label));
  if (!found) throw new Error(`there is no option "${label}"`);
  return found;
};
const highlighted = () => options().find((one) => "highlighted" in one.dataset);

const open = async () => {
  await userEvent.click(root());
  await settled();
};
const opened = { props: { defaultValue: "eu" }, act: open };

export const selectSuite = defineSuite(select, {
  base,
  samples: { value: "us", defaultValue: "eu", placeholder: "Any region" },
  reach: {
    ...fieldStates,
    symbol: { props: { defaultValue: "eu" } },
    popup: opened,
    heading: opened,
    option: opened,
    icon: opened,
    label: opened,
    description: opened,
    check: opened,
    open: opened,
    selected: opened,
    highlighted: { act: async () => userEvent.keyboard("{Tab}{Enter}{ArrowDown}") },
    empty: { props: { items: [] }, act: open },
    loading: { props: { items: [], busy: true }, act: open },
  },
  checks: {
    ...controlChecks(select, {
      base,
      filled: { defaultValue: "us" },
      sends: ["us"],
      named: root,
    }),
    "a steady width": {
      requires: "keeps its width whatever is picked, so that nothing beside it moves",
      async run(target) {
        const items = ["Wohnungsbaugenossenschaft", "Haus", "云服务器"].map((label, index) => ({
          id: `${index}`,
          label,
        }));
        const widths: number[] = [];
        for (const value of [null, ...items.map(({ id }) => id)]) {
          await mount(target, "Select", { ...base, items, value });
          widths.push(Math.round(root().getBoundingClientRect().width));
        }
        expect(new Set(widths).size, `widths: ${widths.join(", ")}`).toBe(1);
      },
    },
    opening: {
      requires:
        "opens with a press, Enter, Space and the arrow keys, closes with Escape, and gives the focus back",
      async run(target) {
        await mount(target, "Select", base);
        expect(root()).toHaveRole("combobox");
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(root());
        for (const key of ["{Enter}", " ", "{ArrowDown}", "{ArrowUp}"]) {
          await userEvent.keyboard(key);
          await poll(options, { message: `options after "${key}"` }).toHaveLength(4);
          expect(root().getAttribute("aria-expanded"), `after "${key}"`).toBe("true");
          await userEvent.keyboard("{Escape}");
          await poll(options, { message: "options after Escape" }).toHaveLength(0);
          expect(document.activeElement, "focus after Escape").toBe(root());
        }
        await open();
        expect(options(), "options after a press").toHaveLength(4);
      },
    },
    picking: {
      requires: "picks with the arrow keys and Enter, and with a press, gives the id and closes",
      async run(target) {
        const given = recorder<string>();
        await mount(target, "Select", { ...base, onValueChange: given.call });
        root().focus();
        await userEvent.keyboard("{Enter}");
        await poll(highlighted).toBeTruthy();
        await userEvent.keyboard("{End}{Enter}");
        expect(given.values, "after End and Enter").toEqual(["au"]);
        await poll(options, { message: "options after Enter" }).toHaveLength(0);
        expect(document.activeElement, "focus after Enter").toBe(root());
        expect(getPart(select, "value").textContent).toBe("Australia");
        await open();
        await userEvent.click(option("America"));
        expect(given.values, "after a press").toEqual(["au", "us"]);
      },
    },
    letters: {
      requires: "leads to an option when its first letters are typed",
      async run(target) {
        await mount(target, "Select", base);
        root().focus();
        await userEvent.keyboard("{Enter}");
        await poll(highlighted).toBeTruthy();
        await userEvent.keyboard("au");
        await poll(() => highlighted()?.textContent).toContain("Australia");
      },
    },
    controlled: {
      requires: "shows the option the project gives, whatever is picked",
      async run(target) {
        const props = { ...base, value: "eu" };
        const { update } = await mount(target, "Select", props);
        await open();
        await userEvent.click(option("America"));
        const shown = () => getPart(select, "value").textContent;
        expect(shown(), "after picking").toBe("Europe");
        await update({ ...props, value: "au" });
        expect(shown(), "after a new value").toBe("Australia");
        await update({ ...props, value: null });
        expect(root().dataset, "after null").toHaveProperty("empty");
        await update({ ...props, value: "gone" });
        expect(shown(), "a value that is not in the list").toBe("gone");
      },
    },
    options: {
      requires:
        "names every option by its label and description, puts it into its group, and says which is picked",
      async run(target) {
        await mount(target, "Select", { ...base, defaultValue: "us" });
        await open();
        const america = option("America");
        expect(america).toHaveRole("option");
        expect(america).toHaveAccessibleName("America Virginia");
        expect(america.getAttribute("aria-selected"), "aria-selected").toBe("true");
        const group = america.closest<HTMLElement>('[role="group"]');
        if (!group) throw new Error("an option with a group is in none");
        expect(group, "its group").toHaveAccessibleName("Far");
        expect(findParts(select, "heading")).toHaveLength(2);
      },
    },
    "disabled-option": {
      requires: "does not pick an option that is not available",
      async run(target) {
        const given = recorder<string>();
        await mount(target, "Select", { ...base, onValueChange: given.call });
        await open();
        expect(option("Asia").getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        await userEvent.click(option("Asia"), { force: true });
        expect(given.values).toEqual([]);
      },
    },
    unavailable: {
      requires: "cannot be focused when disabled; can be focused and not opened when read-only",
      async run(target) {
        const props = { ...base, defaultValue: "eu" };
        await mount(target, "Select", { ...props, disabled: true });
        expect(root()).toBeDisabled();
        await mount(target, "Select", { ...props, readOnly: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when read-only").toBe(root());
        await userEvent.keyboard("{Enter}");
        await settled();
        expect(options(), "options when read-only").toHaveLength(0);
      },
    },
    nothing: {
      requires: "says when there is nothing to pick, and when the options are still being loaded",
      async run(target) {
        const { update } = await mount(target, "Select", { ...base, items: [] });
        await open();
        const before = getPart(select, "empty").textContent;
        expect(before).not.toBe("");
        await update({ ...base, items: [], busy: true });
        expect(findParts(select, "empty"), "while loading").toHaveLength(0);
        expect(getPart(select, "loading").textContent, "while loading").not.toBe(before);
        expect(root().getAttribute("aria-busy"), "aria-busy").toBe("true");
      },
    },
  },
});
