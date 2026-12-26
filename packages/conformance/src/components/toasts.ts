import type { Implementation } from "@openlinkos/livery-spec";
import { dialog, type ToastMessage, toasts } from "@openlinkos/livery-spec";
import { createElement, Fragment, type ReactElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { buttonNamed, element, eventually, hasFocus, opened } from "../shared/overlays.ts";
import { defineSuite, recorder, type Scenario } from "../suite.ts";

const shown = () => findParts(toasts, "toast");
const words = () => findParts(toasts, "title").map((title) => title.textContent);
const buttonIn = (part: "actions" | "close") =>
  getPart(toasts, part).querySelector("button") as HTMLElement;

/** How to bring a message about, for the checks that follow from the definition. */
function saying(message: ToastMessage): Scenario {
  return {
    around: (tested, components, { toast }) =>
      createElement(
        Fragment,
        null,
        element(components.Button, {
          children: "Say it",
          onPress: () => toast(message),
        }),
        tested,
      ),
    async act() {
      await userEvent.click(buttonNamed("Say it"));
      await eventually(() => shown().length, "messages").toBe(1);
      await settled();
    },
  };
}

const long =
  "Wiederherstellungsschlüsselverwaltung db-primary-eu-central-1a.internal.example.com 数据库主节点的备份与恢复策略配置";
const nothing = () => {};

export const toastsSuite = defineSuite(toasts, {
  base: {},
  reach: {
    toast: saying({ title: "Saved" }),
    mark: saying({ title: "A new version is there", status: "info" }),
    description: saying({
      title: "Nearly full",
      description: "Two disks have less than a tenth left.",
      status: "warning",
    }),
    actions: saying({
      title: long,
      description: long,
      status: "danger",
      action: { label: "Try again", onPress: nothing },
    }),
  },
  checks: {
    region: {
      requires: "has a named place that announces what comes into it, before anything does",
      async run(target) {
        await mount(target, "Toasts", {});
        const root = getPart(toasts, "root");
        expect(root).toHaveRole("region");
        expect(root).toHaveAccessibleName();
        expect(root.getAttribute("aria-live"), "aria-live").toBe("polite");
        target.functions.toast({ title: "api-gateway archived" });
        await eventually(words, "the message").toEqual(["api-gateway archived"]);
        expect(root.contains(shown()[0] as Node), "the message is in it").toBe(true);
        expect(document.activeElement, "the focus stays where it is").toBe(document.body);
      },
    },
    status: {
      requires: "says the status in words, and takes `success` when none is given",
      async run(target) {
        await mount(target, "Toasts", {});
        target.functions.toast({ title: "One" });
        await eventually(() => shown()[0]?.dataset.status, "the status").toBe("success");
        const said = new Set<string | null>();
        for (const status of ["success", "info", "warning", "danger"] as const) {
          await mount(target, "Toasts", {});
          target.functions.toast({ title: "One", status });
          await eventually(() => shown()[0]?.dataset.status, "the status").toBe(status);
          const mark = getPart(toasts, "mark").querySelector("svg") as SVGSVGElement;
          expect(mark, `the icon for ${status}`).toHaveAccessibleName();
          said.add(mark.getAttribute("aria-label") ?? mark.textContent);
        }
        expect(said.size, "different words").toBe(4);
      },
    },
    time: {
      requires: "disappears after about 5 seconds, unless it is a warning or a failure",
      async run(target) {
        await mount(target, "Toasts", {});
        const say = target.functions.toast;
        say({ title: "Not sent", status: "danger" });
        say({ title: "Nearly full", status: "warning" });
        say({ title: "Saved" });
        await eventually(() => shown().length, "messages").toBe(3);
        await new Promise((resolve) => setTimeout(resolve, 3_500));
        expect(words(), "after 3.5 seconds").toContain("Saved");
        await eventually(words, "after 7 seconds", 70).not.toContain("Saved");
        expect(words(), "what stays").toEqual(["Nearly full", "Not sent"]);
      },
    },
    pause: {
      requires: "stays while a person points at it",
      async run(target) {
        await mount(target, "Toasts", {});
        target.functions.toast({ title: "Saved" });

        await eventually(() => shown().length, "messages").toBe(1);
        await userEvent.hover(getPart(toasts, "title"));
        await new Promise((resolve) => setTimeout(resolve, 6_000));
        expect(shown().length, "messages under the pointer").toBe(1);
      },
    },
    action: {
      requires: "offers the way back as a button, which closes the message and gives nothing",
      async run(target) {
        const undone = recorder();
        await mount(target, "Toasts", {});
        target.functions.toast({
          title: "api-gateway archived",
          action: { label: "Undo", onPress: undone.call },
        });
        await eventually(() => shown().length, "messages").toBe(1);
        await settled();
        expect(buttonIn("actions")).toHaveAccessibleName("Undo");
        await userEvent.click(buttonIn("actions"));
        await noMessages();
        expect(undone.values, "what onPress gave").toEqual([undefined]);
      },
    },
    close: {
      requires: "is closed by the button in it",
      async run(target) {
        await mount(target, "Toasts", {});
        target.functions.toast({ title: "Not sent", status: "danger" });
        await eventually(() => shown().length, "messages").toBe(1);
        await settled();
        expect(buttonIn("close"), "the button").toHaveAccessibleName();
        await userEvent.click(buttonIn("close"));
        await noMessages();
      },
    },
    keyboard: {
      requires: "is reached with F6, and gives the focus back when the message is closed",
      async run(target) {
        const around = (tested: ReactElement, { Button }: Implementation) =>
          createElement(Fragment, null, element(Button, { children: "Archive" }), tested);
        await mount(target, "Toasts", {}, { around });
        await userEvent.tab();
        const button = buttonNamed("Archive");
        expect(document.activeElement, "focus at the start").toBe(button);
        target.functions.toast({ title: "Not sent", status: "danger" });
        await eventually(() => shown().length, "messages").toBe(1);
        await settled();
        await userEvent.keyboard("{F6}");
        expect(hasFocus(getPart(toasts, "root")), "focus after F6").toBe(true);
        await userEvent.tab();
        await userEvent.keyboard("{Escape}");
        await noMessages();
        await eventually(() => document.activeElement, "focus after it closed").toBe(button);
      },
    },
    several: {
      requires: "shows the newest first and at most three, and the same message only once",
      async run(target) {
        await mount(target, "Toasts", {});
        const say = target.functions.toast;
        for (const title of ["One", "Two", "Two"]) say({ title });
        await eventually(words, "the messages").toEqual(["Two", "One"]);
        for (const title of ["Three", "Four"]) say({ title });
        await eventually(async () => {
          await settled();
          return words();
        }, "the last three").toEqual(["Four", "Three", "Two"]);
      },
    },
    kept: {
      requires:
        "loses no message that stays until it is closed: what has no room waits, and what goes by itself makes room first",
      async run(target) {
        await mount(target, "Toasts", {});
        const say = target.functions.toast;
        say({ title: "One failed", status: "danger" });
        say({ title: "Saved" });
        for (const title of ["Two failed", "Three failed"]) say({ title, status: "danger" });
        const all = ["Three failed", "Two failed", "One failed"];
        await eventually(async () => {
          await settled();
          return words();
        }, "with one that goes by itself").toEqual(all);
        say({ title: "Four failed", status: "danger" });
        await eventually(words, "with one too many").toEqual(["Four failed", ...all.slice(0, 2)]);
        await userEvent.click(buttonIn("close"));
        await eventually(async () => {
          await settled();
          return words();
        }, "after the newest was closed").toEqual(all);
      },
    },
    early: {
      requires: "shows what was said before it was there",
      async run(target) {
        await mount(target, "Button", { children: "No place yet" });
        target.functions.toast({ title: "Signed in" });
        await mount(target, "Toasts", {});
        await eventually(words, "the messages").toEqual(["Signed in"]);
      },
    },
    dialog: {
      requires: "stands above an open dialog, can be read and pressed there, and leaves it open",
      async run(target) {
        const undone = recorder();
        const around = (tested: ReactElement, { Dialog }: Implementation) =>
          createElement(
            Fragment,
            null,
            element(Dialog, { title: "A dialog", defaultOpen: true }),
            tested,
          );
        await mount(target, "Toasts", {}, { around });
        await opened(dialog);
        target.functions.toast({
          title: "Removed",
          action: { label: "Undo", onPress: undone.call },
        });
        await eventually(() => shown().length, "messages").toBe(1);
        await settled();
        const hidden = getPart(toasts, "root").closest('[aria-hidden="true"], [inert]') !== null;
        expect(hidden, "hidden by the dialog").toBe(false);
        await userEvent.click(buttonIn("actions"));
        await noMessages();
        expect(undone.count, "presses").toBe(1);
        expect(findParts(dialog, "root").length, "the dialog").toBe(1);
      },
    },
  },
});

async function noMessages() {
  await eventually(async () => {
    await settled();
    return shown().length;
  }, "messages that are left").toBe(0);
}
