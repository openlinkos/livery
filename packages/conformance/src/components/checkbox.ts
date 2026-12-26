import { checkbox } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { controlChecks, fieldStates, inField, sentBy } from "../shared/controls.ts";
import { defineSuite, recorder } from "../suite.ts";

const base = { label: "Send a copy to me" };
const items = [
  { id: "mail", label: "Mail", description: "At once" },
  { id: "chat", label: "Chat" },
  { id: "phone", label: "Phone", description: "There is no number", disabled: true },
] as const;
const group = { label: "Ways to tell people", items };

const boxes = () => findParts(checkbox, "box");
const ticked = () => boxes().map((box) => box.getAttribute("aria-checked"));

export const checkboxSuite = defineSuite(checkbox, {
  base,
  samples: { value: true, defaultValue: true, items },
  reach: {
    option: { props: { items } },
    required: { ...fieldStates.required, props: base },
    invalid: { ...fieldStates.invalid, props: base },
    mark: { props: { defaultValue: true } },
    checked: { props: { defaultValue: true } },
    description: { props: { description: "It goes to ada@example.com." } },
    disabled: { props: { disabled: true } },
  },
  checks: {
    ...controlChecks(checkbox, {
      base: group,
      filled: { defaultValue: ["mail", "chat"] },
      sends: ["mail", "chat"],
      named: () => getPart(checkbox, "root"),
      // ARIA has no way to say it of a group. The `Field` shows it.
      saysRequired: false,
    }),
    one: {
      requires:
        "is ticked with a press on the box or its words and with Space, and gives true or false",
      async run(target) {
        const given = recorder<boolean>();
        await mount(target, "Checkbox", {
          ...base,
          description: "It goes to ada@example.com.",
          onValueChange: given.call,
        });
        const box = getPart(checkbox, "box");
        expect(box).toHaveRole("checkbox");
        expect(box, "its name").toHaveAccessibleName(base.label);
        expect(box, "its description").toHaveAccessibleDescription("It goes to ada@example.com.");
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(box);
        await userEvent.keyboard(" ");
        expect(given.values, "after Space").toEqual([true]);
        expect(ticked(), "aria-checked").toEqual(["true"]);
        await userEvent.click(box);
        expect(given.values, "after a press on the box").toEqual([true, false]);
        await userEvent.click(getPart(checkbox, "label"));
        expect(given.values, "after a press on the label").toEqual([true, false, true]);
        // The label lies over it.
        await userEvent.click(getPart(checkbox, "description"), { force: true });
        expect(given.count, "changes after a press on the description").toBe(4);
      },
    },
    "one-in-form": {
      requires: "is sent as `on` when it is ticked, and not at all when it is not",
      async run(target) {
        const send = (defaultValue: boolean) =>
          sentBy(target, "Checkbox", { ...base, name: "copy", defaultValue });
        expect(await send(true), "when ticked").toEqual([["copy", "on"]]);
        expect(await send(false), "when not ticked").toEqual([]);
      },
    },
    "one-in-field": {
      requires: "keeps its own name in a `Field`, says that it is required, and stands in a group",
      async run(target) {
        const around = inField({ label: "Terms", error: "Agree to go on.", required: true });
        await mount(target, "Checkbox", base, { around });
        await settled();
        const box = getPart(checkbox, "box");
        expect(box, "its name").toHaveAccessibleName(base.label);
        expect(box).toBeRequired();
        expect(box).toBeInvalid();
        const root = getPart(checkbox, "root");
        expect(root).toHaveRole("group");
        expect(root, "the group").toHaveAccessibleName("Terms");
        expect(root, "the group").toHaveAccessibleDescription(
          expect.stringContaining("Agree to go on."),
        );
      },
    },
    "label-hidden": {
      requires: "keeps its name when the label is hidden",
      async run(target) {
        await mount(target, "Checkbox", { ...base, labelHidden: true });
        expect(getPart(checkbox, "box")).toHaveAccessibleName(base.label);
        const shown = findParts(checkbox, "root")[0]?.getBoundingClientRect().width ?? 0;
        expect(shown, "its width").toBeLessThan(40);
      },
    },
    mixed: {
      requires: "says that it is mixed, and gives true when it is pressed then",
      async run(target) {
        const given = recorder<boolean>();
        const props = { ...base, value: false, onValueChange: given.call };
        const { update } = await mount(target, "Checkbox", { ...props, mixed: true });
        expect(ticked(), "aria-checked").toEqual(["mixed"]);
        await userEvent.click(getPart(checkbox, "box"));
        expect(given.values).toEqual([true]);
        await update({ ...props, value: true, mixed: false });
        expect(ticked(), "after all are ticked").toEqual(["true"]);
      },
    },
    several: {
      requires:
        "with `items` is a group of boxes, each with its name, that gives all that are ticked in their order",
      async run(target) {
        const given = recorder<readonly string[]>();
        const props = { ...group, defaultValue: ["chat"], onValueChange: given.call };
        await mount(target, "Checkbox", props);
        expect(getPart(checkbox, "root")).toHaveRole("group");
        const [mail, chat, phone] = boxes();
        if (!mail || !chat || !phone) throw new Error("there are not three boxes");
        expect(mail, "the first box").toHaveAccessibleName("Mail");
        expect(mail, "the first box").toHaveAccessibleDescription("At once");
        expect(chat, "the second box").toHaveAccessibleName("Chat");
        expect(ticked()).toEqual(["false", "true", "false"]);
        await userEvent.click(mail);
        expect(given.values.at(-1), "after ticking the first").toEqual(["mail", "chat"]);
        await userEvent.click(chat);
        expect(given.values.at(-1), "after unticking the second").toEqual(["mail"]);
        expect(phone.getAttribute("aria-disabled"), "aria-disabled").toBe("true");
        await userEvent.click(phone, { force: true });
        expect(given.count, "changes after a press on the third").toBe(2);
      },
    },
    controlled: {
      requires: "shows the value the project gives, whatever is pressed",
      async run(target) {
        const { update } = await mount(target, "Checkbox", { ...base, value: false });
        await userEvent.click(getPart(checkbox, "box"));
        expect(ticked(), "after a press").toEqual(["false"]);
        await update({ ...base, value: true });
        expect(ticked(), "after a new value").toEqual(["true"]);
        await mount(target, "Checkbox", { ...group, value: ["chat"] });
        await userEvent.click(boxes()[0] as HTMLElement);
        expect(ticked(), "a group after a press").toEqual(["false", "true", "false"]);
      },
    },
    unavailable: {
      requires: "can be focused and not changed when read-only; cannot be focused when disabled",
      async run(target) {
        await mount(target, "Checkbox", { ...base, readOnly: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when read-only").toBe(getPart(checkbox, "box"));
        await userEvent.keyboard(" ");
        expect(ticked(), "after trying to change it").toEqual(["false"]);
        await userEvent.click(getPart(checkbox, "label"));
        expect(ticked(), "after a press on it").toEqual(["false"]);
        await mount(target, "Checkbox", { ...base, disabled: true });
        await userEvent.tab();
        expect(document.activeElement, "focus when disabled").not.toBe(getPart(checkbox, "box"));
        expect(getPart(checkbox, "box").getAttribute("aria-disabled"), "aria-disabled").toBe(
          "true",
        );
      },
    },
  },
});
