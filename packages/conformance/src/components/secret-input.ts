import { secretInput } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { controlChecks, fieldStates, textChecks } from "../shared/controls.ts";
import { defineSuite, recorder } from "../suite.ts";

const base = { label: "Password" };
const secret = "correct horse battery";
const control = () => getPart(secretInput, "control") as HTMLInputElement;
const buttons = () => [
  ...getPart(secretInput, "buttons").querySelectorAll<HTMLButtonElement>("button"),
];
/** The button that shows the secret is always the last one. */
const reveal = async () => {
  const button = buttons().at(-1);
  if (!button) throw new Error("there is no button to show the secret");
  await userEvent.click(button);
  await settled();
  return button;
};
const copy = async () => {
  const button = getPart(secretInput, "copy").querySelector("button");
  if (!button) throw new Error("there is no button to copy the secret");
  await userEvent.click(button);
  await settled();
};

/** Runs the callback with a clipboard that takes everything, or nothing. */
async function withClipboard(
  works: boolean,
  callback: (copied: readonly string[]) => Promise<void>,
): Promise<void> {
  const copied: string[] = [];
  const writeText = async (text: string) => {
    if (!works) throw new DOMException("not allowed", "NotAllowedError");
    copied.push(text);
  };
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  try {
    await callback(copied);
  } finally {
    // The real one is on the prototype.
    Reflect.deleteProperty(navigator, "clipboard");
  }
}

export const secretInputSuite = defineSuite(secretInput, {
  base,
  samples: { placeholder: "Unchanged" },
  reach: {
    ...fieldStates,
    copy: { props: { readOnly: true, defaultValue: secret } },
    copied: {
      props: { readOnly: true, defaultValue: secret },
      act: () => withClipboard(true, copy),
    },
    revealed: { props: { defaultValue: secret }, act: async () => void (await reveal()) },
  },
  checks: {
    ...controlChecks(secretInput, {
      base,
      filled: { defaultValue: secret },
      sends: [secret],
      named: control,
    }),
    ...textChecks(secretInput, base),
    reveal: {
      requires: "hides the secret until a button is pressed, which says whether it is shown",
      async run(target) {
        await mount(target, "SecretInput", { ...base, defaultValue: secret });
        expect(control().type, "at the start").toBe("password");
        const button = await reveal();
        expect(control().type, "after a press").toBe("text");
        expect(button).toHaveAccessibleName(/\S/);
        expect(button.getAttribute("aria-pressed"), "aria-pressed").toBe("true");
        await reveal();
        expect(control().type, "after another press").toBe("password");
      },
    },
    sending: {
      requires: "hides the secret again when its form is sent",
      async run(target) {
        const props = { ...base, defaultValue: secret };
        await mount(target, "SecretInput", props, {
          around: (element) =>
            createElement(
              "form",
              { onSubmit: (event: { preventDefault(): void }) => event.preventDefault() },
              element,
            ),
        });
        await reveal();
        control().form?.requestSubmit();
        await settled();
        expect(control().type).toBe("password");
      },
    },
    token: {
      requires: "keeps the browser from saving or correcting a token",
      async run(target) {
        await mount(target, "SecretInput", { ...base, type: "token" });
        expect(control().autocomplete).toBe("off");
        expect(control().spellcheck, "spelling is checked").toBe(false);
      },
    },
    generate: {
      requires: "makes a long secret, another one each time, shows it, and gives it",
      async run(target) {
        const given = recorder<string>();
        await mount(target, "SecretInput", { ...base, generate: true, onValueChange: given.call });
        for (const time of [1, 2]) {
          const [button] = buttons();
          if (!button || buttons().length < 2) throw new Error("there is no button to generate");
          await userEvent.click(button);
          await settled();
          expect(given.values, "times it was given").toHaveLength(time);
        }
        const [first, second] = given.values;
        expect(first?.length).toBeGreaterThanOrEqual(20);
        for (const kind of [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z\d]/]) expect(first).toMatch(kind);
        expect(second, "the second one").not.toBe(first);
        expect(control().value, "what it shows").toBe(second);
        expect(control().type, "whether it can be read").toBe("text");
      },
    },
    copy: {
      requires: "copies the secret while it stays hidden, and says so, but not what a person typed",
      async run(target) {
        const props = { ...base, readOnly: true, defaultValue: secret };
        await withClipboard(true, async (copied) => {
          await mount(target, "SecretInput", props);
          await copy();
          expect(copied, "what was copied").toEqual([secret]);
          expect(control().type, "after copying").toBe("password");
          const live = document.querySelector('[role="status"]');
          expect(live?.textContent, "what is read out").toMatch(/\S/);
        });
        await mount(target, "SecretInput", { ...base, defaultValue: secret });
        expect(findParts(secretInput, "copy"), "a button for what a person typed").toHaveLength(0);
      },
    },
    strength: {
      requires: "has the strength read out when it changes",
      async run(target) {
        const { update } = await mount(target, "SecretInput", base);
        const live = document.querySelector('[role="status"]');
        const said = [];
        for (const strength of ["weak", "strong"]) {
          await update({ ...base, strength });
          said.push(live?.textContent ?? "");
        }
        expect(said[0], "for a weak one").toMatch(/\S/);
        expect(said[1], "for a strong one").not.toBe(said[0]);
        expect(control(), "its description").toHaveAccessibleDescription(said[1] ?? "");
      },
    },
  },
});
