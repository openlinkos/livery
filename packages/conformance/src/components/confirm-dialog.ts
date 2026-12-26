import {
  type ConfirmDialogProps,
  confirmDialog,
  partSelector,
  textInput,
} from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { composingCheck } from "../shared/input-method.ts";
import { markedBy } from "../shared/moves.ts";
import { closed, dialogChecks, eventually, modalCheck, opened } from "../shared/overlays.ts";
import { defineSuite, recorder } from "../suite.ts";

const base: ConfirmDialogProps = {
  title: "Delete api-gateway?",
  description: "Its records are gone for good.",
  action: "Delete machine",
  defaultOpen: true,
  onConfirm: () => {},
};

const items = [
  { id: "monitors", label: "Monitors", count: 1200 },
  { id: "records", label: "Records" },
];

const many = Array.from({ length: 60 }, (_, index) => ({
  id: String(index),
  label: `Monitor ${index}`,
}));

const buttons = () => [...getPart(confirmDialog, "actions").querySelectorAll("button")];
const action = () => buttons()[0] as HTMLElement;
const cancel = () => buttons()[1] as HTMLElement;
const field = () => getPart(textInput, "control") as HTMLInputElement;
const open = () => findParts(confirmDialog, "root").length === 1;

/** What a project does, with the end of it in the hands of the check. */
function work() {
  let end: { resolve(): void; reject(reason: Error): void } | undefined;
  return {
    start: () =>
      new Promise<void>((resolve, reject) => {
        end = { resolve, reject };
      }),
    done: () => end?.resolve(),
    fail: () => end?.reject(new Error("conformance: this is meant to fail")),
  };
}

/** Keeps the report of a failure that a check brings about out of the output, and counts it. */
async function withoutReports(run: (reports: unknown[]) => Promise<void>): Promise<void> {
  const { error } = console;
  const reports: unknown[] = [];
  console.error = (...values: unknown[]) => reports.push(values);
  try {
    await run(reports);
  } finally {
    console.error = error;
  }
}

export const confirmDialogSuite = defineSuite(confirmDialog, {
  base,
  samples: { items },
  reach: {
    error: { props: { error: "Three monitors still use it." } },
    count: { props: { items } },
    overflowing: { props: { items: many } },
    phrase: { props: { phrase: "api-gateway" } },
  },
  checks: {
    ...dialogChecks(confirmDialog, { base, role: "alertdialog", title: base.title }),
    modal: modalCheck(confirmDialog, base),
    "way-out": {
      requires:
        "gives the focus to the button that changes nothing, which closes without onConfirm",
      async run(target) {
        const confirmed = recorder();
        const changes = recorder<boolean>();
        const props = { ...base, onConfirm: confirmed.call, onOpenChange: changes.call };
        await mount(target, "ConfirmDialog", props);
        await opened(confirmDialog);
        await eventually(() => document.activeElement, "focus").toBe(cancel());
        await userEvent.keyboard("{Enter}");
        await closed(confirmDialog);
        expect(confirmed.count, "confirmed").toBe(0);
        expect(changes.values, "what onOpenChange gave").toEqual([false]);
      },
    },
    beside: {
      requires: "stays when a person presses beside it",
      async run(target) {
        await mount(target, "ConfirmDialog", base);
        await opened(confirmDialog);
        await userEvent.click(getPart(confirmDialog, "scrim"), { position: { x: 4, y: 4 } });
        await settled();
        expect(open(), "open after a press beside it").toBe(true);
      },
    },
    confirm: {
      requires: "calls onConfirm once, gives nothing, and closes",
      async run(target) {
        const confirmed = recorder();
        await mount(target, "ConfirmDialog", { ...base, onConfirm: confirmed.call });
        await opened(confirmDialog);
        expect(action(), "the button that does it").toHaveAccessibleName(base.action);
        await userEvent.click(action());
        await closed(confirmDialog);
        expect(confirmed.values, "what onConfirm gave").toEqual([undefined]);
      },
    },
    busy: {
      requires:
        "while the promise of onConfirm is open, is busy and does nothing twice, and closes when it is kept",
      async run(target) {
        const { start, done } = work();
        const confirmed = recorder();
        const onConfirm = () => {
          confirmed.call();
          return start();
        };
        await mount(target, "ConfirmDialog", { ...base, onConfirm });
        await opened(confirmDialog);
        await userEvent.click(action());
        await eventually(() => action().getAttribute("aria-busy"), "busy").toBe("true");
        await userEvent.click(action(), { force: true });
        expect(confirmed.count, "started").toBe(1);
        done();
        await closed(confirmDialog);
      },
    },
    failure: {
      requires:
        "when the promise is broken, stays open, says so, and can be tried again without the old words",
      async run(target) {
        await withoutReports(async (reports) => {
          const { start, fail } = work();
          await mount(target, "ConfirmDialog", { ...base, onConfirm: start });
          await opened(confirmDialog);
          await userEvent.click(action());
          fail();
          await eventually(() => findParts(confirmDialog, "error").length, "error").toBe(1);
          expect(getPart(confirmDialog, "error")).toHaveRole("alert");
          expect(open(), "still open").toBe(true);
          expect(reports.length, "told to the console").toBe(1);
          expect(document.activeElement, "focus").toBe(action());
          await userEvent.click(action());
          await eventually(() => findParts(confirmDialog, "error").length, "old error").toBe(0);
        });
      },
    },
    outcome: {
      requires: "says for a moment that it has failed",
      async run(target) {
        await withoutReports(async () => {
          const { start, fail } = work();
          await mount(target, "ConfirmDialog", { ...base, onConfirm: start });
          await opened(confirmDialog);
          const marked = await markedBy(
            "data-outcome",
            partSelector(confirmDialog, "root"),
            [],
            async () => {
              await userEvent.click(action());
              fail();
              await eventually(() => findParts(confirmDialog, "error").length, "error").toBe(1);
            },
          );
          expect(new Set(marked.map(({ sign }) => sign)), "data-outcome").toEqual(
            new Set(["failure"]),
          );
        });
      },
    },
    "closed-early": {
      requires: "can be closed while the work is under way, and does not close again afterwards",
      async run(target) {
        const { start, done } = work();
        const changes = recorder<boolean>();
        const props = { ...base, onConfirm: start, onOpenChange: changes.call };
        await mount(target, "ConfirmDialog", props);
        await opened(confirmDialog);
        await userEvent.click(action());
        await eventually(() => action().getAttribute("aria-busy"), "busy").toBe("true");
        await userEvent.click(cancel());
        await closed(confirmDialog);
        done();
        await settled();
        expect(changes.values, "what onOpenChange gave").toEqual([false]);
      },
    },
    phrase: {
      requires:
        "with a phrase, takes only exactly that, says so at the field, and Enter in the field confirms",
      async run(target) {
        const confirmed = recorder();
        const props = { ...base, phrase: "api-gateway", onConfirm: confirmed.call };
        await mount(target, "ConfirmDialog", props);
        await opened(confirmDialog);
        await eventually(() => document.activeElement, "focus").toBe(field());
        expect(field()).toHaveAccessibleName(expect.stringContaining("api-gateway"));
        await userEvent.keyboard("API");
        await userEvent.click(action());
        expect(confirmed.count, "confirmed with something else").toBe(0);
        expect(field().getAttribute("aria-invalid"), "wrong").toBe("true");
        expect(field()).toHaveAccessibleDescription(expect.stringContaining("api-gateway"));
        expect(document.activeElement, "focus after something else").toBe(field());
        await userEvent.clear(field());
        await userEvent.keyboard("api-gateway{Enter}");
        await closed(confirmDialog);
        expect(confirmed.count, "confirmed with the phrase").toBe(1);
      },
    },
    composing: composingCheck(async (target, onConfirm) => {
      await mount(target, "ConfirmDialog", { ...base, phrase: "北京", onConfirm });
      await opened(confirmDialog);
      return field();
    }),
    items: {
      requires:
        "lists what will be lost with how many there are, reads it when it opens, and scrolls it",
      async run(target) {
        await mount(target, "ConfirmDialog", { ...base, items });
        const root = await opened(confirmDialog);
        const [first] = findParts(confirmDialog, "entry");
        expect(first, "an entry").toHaveRole("listitem");
        expect(getPart(confirmDialog, "count").textContent, "a number").toMatch(/^1\D?200$/);
        expect(first?.textContent, "words between label and number").toMatch(/^Monitors\s1/);
        expect(root).toHaveAccessibleDescription(expect.stringContaining("Monitors"));

        await mount(target, "ConfirmDialog", { ...base, items: many });
        await opened(confirmDialog);
        const list = getPart(confirmDialog, "list");
        const { bottom } = getPart(confirmDialog, "actions").getBoundingClientRect();
        expect(bottom, "the buttons are in view").toBeLessThanOrEqual(window.innerHeight);
        await eventually(() => list.tabIndex, "the keyboard reaches the list").toBe(0);
      },
    },
  },
});
