import { confirmDialog, type DialogProps, dialog, textInput } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import {
  changedCheck,
  closed,
  dialogChecks,
  distanceCheck,
  enteredCheck,
  eventually,
  labelled,
  modalCheck,
  opened,
  opener,
  scrollingCheck,
  submitCheck,
  tall,
} from "../shared/overlays.ts";
import { defineSuite, recorder } from "../suite.ts";

const base: DialogProps = { title: "Add a machine", defaultOpen: true };

const closeButton = () => getPart(dialog, "close").querySelector("button") as HTMLElement;

export const dialogSuite = defineSuite(dialog, {
  base,
  reach: {
    overflowing: { props: { children: tall() } },
  },
  checks: {
    ...dialogChecks(dialog, { base, role: "dialog", title: "Add a machine" }),
    modal: modalCheck(dialog, base),
    distance: distanceCheck(dialog, base),
    "first-field": {
      requires: "gives the focus to the first field, or to itself when there is none",
      async run(target) {
        await mount(target, "Dialog", { ...base, children: labelled(target.components, "Name") });
        await opened(dialog);
        const input = getPart(textInput, "control");
        await eventually(() => document.activeElement, "focus with a field").toBe(input);
        await mount(target, "Dialog", {
          ...base,
          actions: opener(target.components, "Restart now"),
        });
        const root = await opened(dialog);
        await eventually(() => document.activeElement, "focus without a field").toBe(root);
      },
    },
    closing: {
      requires: "is closed by the button in it and by a press beside it",
      async run(target) {
        for (const [way, act] of [
          ["the button", () => userEvent.click(closeButton())],
          ["a press beside it", () => pressBeside()],
        ] as const) {
          const changes = recorder<boolean>();
          await mount(target, "Dialog", { ...base, onOpenChange: changes.call });
          await opened(dialog);
          expect(closeButton(), way).toHaveAccessibleName();
          await act();
          await closed(dialog);
          expect(changes.values, `what onOpenChange gave after ${way}`).toEqual([false]);
        }
      },
    },
    "shown-once": {
      requires: "with `shownOnce`, stays when a person presses beside it, and closes with Escape",
      async run(target) {
        await mount(target, "Dialog", { ...base, shownOnce: true });
        await opened(dialog);
        await pressBeside();
        await settled();
        expect(findParts(dialog, "root").length, "open after a press beside it").toBe(1);
        await userEvent.keyboard("{Escape}");
        await closed(dialog);
      },
    },
    changed: changedCheck(dialog, { base, question: confirmDialog }),
    entered: enteredCheck(dialog, { base, question: confirmDialog }),
    submit: submitCheck(dialog, base),
    scrolling: scrollingCheck(dialog, base),
  },
});

/** Where the scrim is, in the corner of the window. */
async function pressBeside() {
  await userEvent.click(getPart(dialog, "scrim"), { position: { x: 4, y: 4 } });
}
