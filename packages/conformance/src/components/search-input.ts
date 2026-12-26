import { searchInput, textInput } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { controlChecks, fieldStates, textChecks } from "../shared/controls.ts";
import { endsOfWords, enterWord, typeAndEnter } from "../shared/input-method.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

const base = { label: "Search machines" };
const control = () => getPart(searchInput, "control") as HTMLInputElement;
const clearButton = () => {
  const button = getPart(searchInput, "clear").querySelector("button");
  if (!button) throw new Error("there is no button to empty it");
  return button;
};

export const searchInputSuite = defineSuite(searchInput, {
  base,
  samples: { placeholder: "Name or address", shortcut: "/" },
  reach: {
    ...fieldStates,
    shortcut: { props: { shortcut: "/" } },
    clear: { props: { defaultValue: "db" } },
  },
  checks: {
    ...controlChecks(searchInput, {
      base,
      filled: { defaultValue: "db" },
      sends: ["db"],
      named: control,
      saysRequired: false,
    }),
    ...textChecks(searchInput, base, { canBeReadOnly: false }),
    semantics: {
      requires: "is a search box, and has a name also when it is given none",
      async run(target) {
        await mount(target, "SearchInput", {});
        expect(control()).toHaveRole("searchbox");
        expect(control()).toHaveAccessibleName(/\S/);
      },
    },
    clearing: {
      requires: "is emptied by its button, which keeps the focus in the input",
      async run(target) {
        const changed = recorder<string>();
        const committed = recorder<string>();
        await mount(target, "SearchInput", {
          ...base,
          defaultValue: "db",
          onValueChange: changed.call,
          onValueCommit: committed.call,
        });
        expect(clearButton()).toHaveAccessibleName(/\S/);
        await userEvent.click(clearButton());
        expect(control().value).toBe("");
        expect(changed.values, "what onValueChange gives").toEqual([""]);
        expect(committed.values, "what onValueCommit gives").toEqual([""]);
        expect(document.activeElement, "focus after a press").toBe(control());
        expect(findParts(searchInput, "clear"), "the button when it is empty").toHaveLength(0);
      },
    },
    escape: {
      requires: "is emptied by Escape, which goes on to what is around it only when it is empty",
      async run(target) {
        const passed = recorder<string>();
        await mount(
          target,
          "SearchInput",
          { ...base, defaultValue: "db" },
          {
            around: (element) =>
              createElement(
                "div",
                { onKeyDown: (event: { key: string }) => passed.call(event.key) },
                element,
              ),
          },
        );
        control().focus();
        await userEvent.keyboard("{Escape}");
        expect(control().value, "after Escape").toBe("");
        expect(passed.values, "what goes on").toEqual([]);
        await userEvent.keyboard("{Escape}");
        expect(passed.values, "what goes on when it is empty").toEqual(["Escape"]);
      },
    },
    commit: {
      requires: "gives the words when a person stops typing or presses Enter, and never twice",
      async run(target) {
        const committed = recorder<string>();
        await mount(target, "SearchInput", { ...base, onValueCommit: committed.call });
        control().focus();
        await userEvent.keyboard("db");
        expect(committed.values, "before a pause").toEqual([]);
        await poll(() => committed.values, { message: "after a pause" }).toEqual(["db"]);
        await typeAndEnter(control(), "-1");
        expect(committed.values, "after Enter").toEqual(["db", "db-1"]);
        await new Promise((resolve) => setTimeout(resolve, 400));
        expect(committed.values, "a pause after Enter").toEqual(["db", "db-1"]);
      },
    },
    composing: {
      requires: "waits for the word, not for the letters that an input method shows on the way",
      async run(target) {
        const pause = () => new Promise((resolve) => setTimeout(resolve, 400));
        for (const first of endsOfWords) {
          const committed = recorder<string>();
          await mount(target, "SearchInput", { ...base, onValueCommit: committed.call });
          const field = control();
          field.focus();
          field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
          await userEvent.keyboard("shuju");
          await pause();
          expect(committed.values, "while composing").toEqual([]);
          await enterWord(field, "数据", first);
          expect(committed.values, `right after Enter, ${first}`).toEqual([]);
          await poll(() => committed.values, { message: "the word" }).toEqual(["数据"]);
          await pause();
          expect(committed.values, "a pause after the word").toEqual(["数据"]);
        }
      },
    },
    shortcut: {
      requires:
        "takes the focus when its key is pressed anywhere, but not while a person types somewhere else",
      async run(target) {
        await mount(
          target,
          "SearchInput",
          { ...base, shortcut: "/", defaultValue: "db" },
          {
            around: (element, { TextInput }) =>
              createElement("div", {}, createElement(TextInput, { label: "Other" }), element),
          },
        );
        await userEvent.keyboard("/");
        expect(document.activeElement, "focus after the key").toBe(control());
        expect(control().value, "the key is not typed").toBe("db");
        await userEvent.keyboard("x");
        expect(control().value, "typing replaces what was there").toBe("x");
        const other = getPart(textInput, "control") as HTMLInputElement;
        other.focus();
        await userEvent.keyboard("/");
        expect(document.activeElement, "focus while typing").toBe(other);
        expect(other.value).toBe("/");
        expect(control().getAttribute("aria-keyshortcuts"), "what assistive technology reads").toBe(
          "/",
        );
      },
    },
  },
});
