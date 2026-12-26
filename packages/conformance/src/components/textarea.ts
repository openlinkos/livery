import { textarea } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { getPart, mount } from "../mount.ts";
import { controlChecks, fieldStates, textChecks } from "../shared/controls.ts";
import { defineSuite } from "../suite.ts";

const base = { label: "Note" };
const control = () => getPart(textarea, "control") as HTMLTextAreaElement;

export const textareaSuite = defineSuite(textarea, {
  base,
  samples: { placeholder: "What is it for?" },
  reach: fieldStates,
  checks: {
    ...controlChecks(textarea, {
      base,
      filled: { defaultValue: "one\ntwo" },
      sends: ["one\ntwo"],
      named: control,
    }),
    ...textChecks(textarea, base),
    lines: {
      requires: "takes a new line with Enter, and does not send the form",
      async run(target) {
        await mount(target, "Textarea", { ...base, defaultValue: "a" });
        control().focus();
        await userEvent.keyboard("{End}{Enter}b");
        expect(control()).toHaveRole("textbox");
        expect(control().value).toBe("a\nb");
      },
    },
    size: {
      requires: "is several lines high when empty, and never so high that it fills the window",
      async run(target) {
        await mount(target, "Textarea", base);
        const line = Number.parseFloat(getComputedStyle(control()).lineHeight);
        expect(control().clientHeight, "height when empty").toBeGreaterThanOrEqual(3 * line);
        await mount(target, "Textarea", { ...base, defaultValue: "line\n".repeat(500) });
        expect(control().clientHeight, "height with 500 lines").toBeLessThan(innerHeight);
        expect(control().scrollHeight, "its content can be scrolled").toBeGreaterThan(
          control().clientHeight,
        );
      },
    },
    code: {
      requires: "leaves text for machines as it is typed",
      async run(target) {
        await mount(target, "Textarea", { ...base, type: "code" });
        expect(control().spellcheck, "spelling is checked").toBe(false);
        expect(control().autocapitalize, "capitals").toMatch(/off|none/);
      },
    },
  },
});
