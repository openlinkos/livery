import { oneTimeCodeInput } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { controlChecks, fieldStates } from "../shared/controls.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

const base = { label: "Code" };
const digits = () => findParts(oneTimeCodeInput, "digit") as HTMLInputElement[];
const shown = () => digits().map(({ value }) => value || "_");

const paste = (text: string) => {
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", text);
  const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData });
  document.activeElement?.dispatchEvent(event);
};

export const oneTimeCodeInputSuite = defineSuite(oneTimeCodeInput, {
  base,
  reach: fieldStates,
  checks: {
    ...controlChecks(oneTimeCodeInput, {
      base,
      filled: { defaultValue: "123456" },
      sends: ["123456"],
      named: () => getPart(oneTimeCodeInput, "root"),
      // It is a group, and ARIA has no way to say it of one. The digits say it.
      saysRequired: false,
    }),
    names: {
      requires: "has a box for every digit, each with a name, in one stop for Tab",
      async run(target) {
        await mount(target, "OneTimeCodeInput", { ...base, length: 8 });
        expect(digits()).toHaveLength(8);
        const [first, second] = digits();
        expect(first, "the first box").toHaveAccessibleName("Code");
        expect(second, "the second box").toHaveAccessibleName(/2.*8|8.*2/);
        expect(digits().filter(({ tabIndex }) => tabIndex === 0)).toHaveLength(1);
        await mount(target, "OneTimeCodeInput", base);
        expect(digits(), "boxes when no length is given").toHaveLength(6);
      },
    },
    autofill: {
      requires: "lets a phone fill in the code from a message, and shows digits as the keyboard",
      async run(target) {
        await mount(target, "OneTimeCodeInput", base);
        expect(digits()[0]?.autocomplete).toBe("one-time-code");
        expect(digits()[0]?.inputMode).toBe("numeric");
      },
    },
    typing: {
      requires: "goes on to the next box after each digit, and takes nothing but digits",
      async run(target) {
        const given = recorder<string>();
        const complete = recorder<string>();
        await mount(target, "OneTimeCodeInput", {
          ...base,
          length: 4,
          onValueChange: given.call,
          onValueCommit: complete.call,
        });
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(digits()[0]);
        await userEvent.keyboard("1x23");
        expect(shown()).toEqual(["1", "2", "3", "_"]);
        expect(document.activeElement, "focus after three digits").toBe(digits()[3]);
        expect(complete.values, "before the last digit").toEqual([]);
        await userEvent.keyboard("4");
        expect(given.values, "what onValueChange gives").toEqual(["1", "12", "123", "1234"]);
        expect(complete.values, "what onValueCommit gives").toEqual(["1234"]);
      },
    },
    correcting: {
      requires: "goes back with Backspace, and moves with the arrow keys, Home and End",
      async run(target) {
        await mount(target, "OneTimeCodeInput", { ...base, length: 4, defaultValue: "1234" });
        digits()[3]?.focus();
        await userEvent.keyboard("{Backspace}{Backspace}");
        expect(shown(), "after Backspace").toEqual(["1", "2", "_", "_"]);
        await userEvent.keyboard("{Home}{ArrowRight}9");
        expect(shown(), "after the arrow keys").toEqual(["1", "9", "_", "_"]);
      },
    },
    pasting: {
      requires: "takes a whole code that is pasted, with spaces and hyphens in it",
      async run(target) {
        const complete = recorder<string>();
        await mount(target, "OneTimeCodeInput", { ...base, onValueCommit: complete.call });
        digits()[0]?.focus();
        paste(" 123-456 ");
        await poll(shown).toEqual(["1", "2", "3", "4", "5", "6"]);
        expect(complete.values).toEqual(["123456"]);
      },
    },
    controlled: {
      requires: "shows the digits the project gives, whatever is typed",
      async run(target) {
        const props = { ...base, length: 4, value: "12" };
        const { update } = await mount(target, "OneTimeCodeInput", props);
        digits()[2]?.focus();
        await userEvent.keyboard("3");
        expect(shown(), "after typing").toEqual(["1", "2", "_", "_"]);
        await update({ ...props, value: "" });
        expect(shown(), "after it was emptied").toEqual(["_", "_", "_", "_"]);
      },
    },
  },
});
