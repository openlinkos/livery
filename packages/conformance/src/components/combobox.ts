import { type ComboboxProps, combobox } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { controlChecks, fieldStates, sentBy } from "../shared/controls.ts";
import { emptiedCheck } from "../shared/emptied.ts";
import { composingCheck } from "../shared/input-method.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

const items = [
  { id: "ada", label: "Ada", description: "Research", icon: "person", group: "People" },
  { id: "zoe", label: "Zoé", description: "Support", icon: "person", group: "People" },
  { id: "bot", label: "Night watch", icon: "agent", group: "Agents", keywords: ["cron"] },
  { id: "old", label: "Old watch", icon: "agent", group: "Agents", disabled: true },
] as const satisfies ComboboxProps["items"];

const many = Array.from({ length: 5000 }, (_, index) => ({
  id: `m${index}`,
  label: `machine-${index}`,
}));

const base = { label: "Owner", items };
const several = { ...base, multiple: true, defaultValue: ["ada", "bot"] };
const control = () => getPart(combobox, "control") as HTMLInputElement;
/** The options that can be seen. The others may wait for the next time. */
const options = () => findParts(combobox, "option").filter((one) => one.checkVisibility());
const labels = () =>
  options().map((one) => one.querySelector('[data-livery="combobox.label"]')?.textContent);
const option = (label: string) => {
  const found = options().find((element) => element.textContent?.includes(label));
  if (!found) throw new Error(`there is no option "${label}"`);
  return found;
};
const highlighted = () => options().find((one) => "highlighted" in one.dataset);
const picked = () => findParts(combobox, "picked").map(({ textContent }) => textContent);
const words = (part: "empty" | "loading" | "rest") =>
  findParts(combobox, part)[0]?.textContent ?? "";

const open = async () => {
  await userEvent.click(control());
  await settled();
};
const opened = { props: { defaultValue: "ada" }, act: open };

export const comboboxSuite = defineSuite(combobox, {
  base,
  samples: {
    value: "zoe",
    defaultValue: "ada",
    placeholder: "Anybody",
  },
  reach: {
    ...fieldStates,
    picked: { props: several },
    clear: { props: { clearable: true, defaultValue: "ada" } },
    popup: opened,
    heading: opened,
    option: opened,
    icon: opened,
    label: opened,
    description: opened,
    check: opened,
    open: opened,
    selected: opened,
    highlighted: { act: async () => userEvent.keyboard("{Tab}{ArrowDown}{ArrowDown}") },
    empty: { props: { items: [] }, act: open },
    loading: { props: { items: [], busy: true }, act: open },
    rest: { props: { items: many }, act: open },
  },
  checks: {
    ...controlChecks(combobox, {
      base,
      filled: { defaultValue: "zoe" },
      sends: ["zoe"],
      named: control,
    }),
    opening: {
      requires:
        "opens with a press, the arrow keys and typing, and closes with Escape, which picks and clears nothing",
      async run(target) {
        const given = recorder<unknown>();
        await mount(target, "Combobox", {
          ...base,
          defaultValue: "ada",
          onValueChange: given.call,
        });
        expect(control()).toHaveRole("combobox");
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(control());
        expect(options(), "options after Tab").toHaveLength(0);
        for (const key of ["{ArrowDown}", "{ArrowUp}"]) {
          await userEvent.keyboard(key);
          await poll(options, { message: `options after "${key}"` }).toHaveLength(4);
          expect(control().getAttribute("aria-expanded"), `after "${key}"`).toBe("true");
          await userEvent.keyboard("{Escape}");
          await poll(options, { message: "options after Escape" }).toHaveLength(0);
        }
        await userEvent.keyboard("{Escape}");
        expect(control().value, "after a second Escape").toBe("Ada");
        expect(given.count, "times that a value was given").toBe(0);
        await open();
        expect(options(), "options after a press").toHaveLength(4);
      },
    },
    searching: {
      requires:
        "finds options by all words in the label, the description and the keywords, without regard to case and accents",
      async run(target) {
        await mount(target, "Combobox", base);
        control().focus();
        const found = async (words: string) => {
          await userEvent.fill(control(), words);
          await settled();
          return labels();
        };
        expect(await found("zoe"), "without the accent").toEqual(["Zoé"]);
        expect(await found("RESEARCH"), "in the description").toEqual(["Ada"]);
        expect(await found("cron"), "in the keywords").toEqual(["Night watch"]);
        expect(await found("watch ni"), "two words").toEqual(["Night watch"]);
        expect(await found("xyz"), "nothing").toEqual([]);
        expect(words("empty"), "when nothing fits").toContain("xyz");
      },
    },
    picking: {
      requires:
        "picks the first that fits with Enter, gives its id, closes, and shows its label; typing something else and leaving changes nothing",
      async run(target) {
        const given = recorder<string | null>();
        await mount(target, "Combobox", { ...base, onValueChange: given.call });
        control().focus();
        await userEvent.keyboard("nig");
        await poll(highlighted, { message: "the first that fits" }).toBeTruthy();
        expect(control().getAttribute("aria-activedescendant")).toBe(highlighted()?.id);
        await userEvent.keyboard("{Enter}");
        expect(given.values, "after Enter").toEqual(["bot"]);
        await poll(options, { message: "options after Enter" }).toHaveLength(0);
        expect(control().value).toBe("Night watch");
        await open();
        expect(options(), "options when it is opened again").toHaveLength(4);
        await userEvent.click(option("Ada"));
        expect(given.values, "after a press").toEqual(["bot", "ada"]);
        await userEvent.keyboard("x");
        await userEvent.keyboard("{Escape}");
        await poll(() => control().value, { message: "after leaving" }).toBe("Ada");
        expect(given.count, "times that a value was given").toBe(2);
      },
    },
    composing: composingCheck(async (target, onValueChange) => {
      const cities = ["北京", "北京南"].map((label) => ({ id: label, label }));
      await mount(target, "Combobox", { label: "City", items: cities, onValueChange });
      await open();
      return control();
    }),
    clearing: {
      requires:
        "when it is `clearable`, gives null when it is cleared with the button or by emptying the text",
      async run(target) {
        const given = recorder<string | null>();
        const props = {
          ...base,
          clearable: true,
          defaultValue: "ada",
          onValueChange: given.call,
        };
        await mount(target, "Combobox", props);
        const button = getPart(combobox, "clear").querySelector("button");
        if (!button) throw new Error("there is no button to clear it");
        expect(button.ariaLabel, "the name of the button").toMatch(/\S/);
        await userEvent.click(button);
        expect(given.values, "after the button").toEqual([null]);
        expect(document.activeElement, "focus after the button").toBe(control());
        expect(control().value).toBe("");
        expect(findParts(combobox, "clear")).toHaveLength(0);
        await mount(target, "Combobox", { ...props, readOnly: true });
        expect(findParts(combobox, "clear"), "a button when read-only").toHaveLength(0);
        await mount(target, "Combobox", { ...props, clearable: false });
        expect(findParts(combobox, "clear"), "a button without `clearable`").toHaveLength(0);
        await mount(target, "Combobox", props);
        await userEvent.fill(control(), "");
        expect(given.values, "after emptying the text").toEqual([null, null]);
      },
    },
    emptied: emptiedCheck("Combobox", {
      props: base,
      value: "ada",
      shown: () => control().value,
      empty: () => userEvent.fill(control(), ""),
    }),
    several: {
      requires:
        "with `multiple` shows all that are picked, adds and stays open, and removes with a button, with Backspace and with the arrow keys and Delete",
      async run(target) {
        const given = recorder<readonly string[]>();
        await mount(target, "Combobox", { ...several, onValueChange: given.call });
        expect(picked()).toEqual(["Ada", "Night watch"]);
        control().focus();
        await userEvent.keyboard("zo");
        await poll(highlighted).toBeTruthy();
        await userEvent.keyboard("{Enter}");
        expect(given.values.at(-1), "after adding").toEqual(["ada", "bot", "zoe"]);
        await poll(() => control().value, { message: "what was typed, after adding" }).toBe("");
        await open();
        expect(option("Ada").getAttribute("aria-selected"), "aria-selected").toBe("true");
        await userEvent.click(option("Ada"));
        expect(given.values.at(-1), "after pressing it again").toEqual(["bot", "zoe"]);
        expect(options(), "options after pressing one").toHaveLength(4);
        await userEvent.keyboard("{Escape}{Backspace}");
        expect(given.values.at(-1), "after Backspace").toEqual(["bot"]);
        const [first] = findParts(combobox, "picked");
        const button = first?.querySelector("button");
        expect(button?.ariaLabel, "the button").toContain("Night watch");
        await userEvent.keyboard("{ArrowLeft}");
        expect(document.activeElement, "focus after the arrow key").toBe(first);
        await userEvent.keyboard("{Delete}");
        expect(given.values.at(-1), "after Delete").toEqual([]);
        expect(document.activeElement, "focus after Delete").toBe(control());
        expect(await sentBy(target, "Combobox", { ...several, name: "sent" })).toEqual([
          ["sent", "ada"],
          ["sent", "bot"],
        ]);
      },
    },
    loading: {
      requires:
        "with `onSearchCommit` gives what was typed, shows the items as they are, says that it is loading, and keeps the label of what is picked",
      async run(target) {
        const typed = recorder<string>();
        const props = { ...base, defaultValue: "ada", onSearchCommit: typed.call };
        const { update } = await mount(target, "Combobox", props);
        await userEvent.fill(control(), "eve");
        await poll(() => typed.values.at(-1), { message: "what was typed" }).toBe("eve");
        expect(labels(), "options while they are looked for").toHaveLength(4);
        await update({ ...props, items: [], busy: true });
        expect(words("loading"), "while loading").toMatch(/\S/);
        expect(words("empty"), "while loading").toBe("");
        expect(getPart(combobox, "popup").getAttribute("aria-busy"), "aria-busy").toBe("true");
        await update({ ...props, items: [] });
        expect(words("empty"), "when nothing was found").toMatch(/\S/);
        expect(words("loading"), "when nothing was found").toBe("");
        await update({ ...props, items: [{ id: "eva", label: "Eva", description: "Sales" }] });
        expect(labels(), "options that were found").toEqual(["Eva"]);
        await userEvent.keyboard("{Escape}");
        await poll(() => control().value, { message: "the label" }).toBe("Ada");
        await poll(() => typed.values.at(-1), { message: "when done" }).toBe("");
      },
    },
    many: {
      requires: "shows a part of very many options and says so, and finds all of them",
      async run(target) {
        await mount(target, "Combobox", { ...base, items: many });
        await open();
        const shown = options().length;
        expect(shown, "options at once").toBeLessThanOrEqual(100);
        expect(words("rest"), "what it says").toContain(String(shown));
        await userEvent.keyboard("4999");
        await poll(labels).toEqual(["machine-4999"]);
        expect(words("rest"), "when all are shown").toBe("");
      },
    },
    controlled: {
      requires: "shows the option the project gives, whatever is picked",
      async run(target) {
        const props = { ...base, value: "ada" };
        const { update } = await mount(target, "Combobox", props);
        await open();
        await userEvent.click(option("Zoé"));
        await poll(() => control().value, { message: "after picking" }).toBe("Ada");
        await update({ ...props, value: "zoe" });
        expect(control().value, "after a new value").toBe("Zoé");
        await update({ ...props, value: null });
        expect(control().value, "after null").toBe("");
        await update({ ...props, value: "gone" });
        expect(control().value, "a value that is not in the list").toBe("gone");
      },
    },
    options: {
      requires: "names every option by its label and description, and puts it into its group",
      async run(target) {
        await mount(target, "Combobox", { ...base, defaultValue: "ada" });
        await open();
        const ada = option("Ada");
        expect(ada).toHaveRole("option");
        expect(ada).toHaveAccessibleName("Ada Research");
        expect(ada.getAttribute("aria-selected"), "aria-selected").toBe("true");
        const group = ada.closest<HTMLElement>('[role="group"]');
        if (!group) throw new Error("an option with a group is in none");
        expect(group, "its group").toHaveAccessibleName("People");
      },
    },
    "disabled-option": {
      requires: "does not pick an option that is not available",
      async run(target) {
        const given = recorder<unknown>();
        await mount(target, "Combobox", { ...base, onValueChange: given.call });
        await open();
        expect(option("Old watch").getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        await userEvent.click(option("Old watch"), { force: true });
        expect(given.values).toEqual([]);
      },
    },
    unavailable: {
      requires: "cannot be focused when disabled; can be focused and not opened when read-only",
      async run(target) {
        await mount(target, "Combobox", { ...several, disabled: true });
        expect(control()).toBeDisabled();
        await mount(target, "Combobox", { ...several, readOnly: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when read-only").toBe(control());
        await userEvent.keyboard("{ArrowDown}{Backspace}");
        await settled();
        expect(options(), "options when read-only").toHaveLength(0);
        expect(picked(), "what is picked").toEqual(["Ada", "Night watch"]);
      },
    },
  },
});
