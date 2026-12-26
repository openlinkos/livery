import type { Implementation } from "@openlinkos/livery-spec";
import { type SaveBarProps, saveBar } from "@openlinkos/livery-spec";
import { createElement, Fragment, type ReactElement, useState } from "react";
import { expect } from "vitest";
import { page, userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled, stageName } from "../mount.ts";
import { element, eventually, focused, hasFocus, labelled, tall } from "../shared/overlays.ts";
import { defineSuite, recorder } from "../suite.ts";

const change = { id: "name", label: "Name", before: "api", after: "api-gateway" };
const base: SaveBarProps = { items: [change], onSave: () => {}, onDiscard: () => {} };
const many = ["Region", "Disk", "Owner", "Backups"].map((label) => ({ id: label, label }));
const long =
  "Wiederherstellungsschlüsselverwaltung db-primary-eu-central-1a.internal.example.com 数据库主节点的备份与恢复策略配置";

const buttons = () => [...getPart(saveBar, "actions").querySelectorAll("button")];
const save = () => buttons()[0] as HTMLElement;
const discard = () => buttons()[1] as HTMLElement;
const input = (label: string) => page.getByLabelText(label, { exact: true }).element();

/** Everything on the page that is read when it changes. */
const heard = () =>
  [...document.querySelectorAll("[role=status], [role=alert], [aria-live=polite]")]
    .map(({ textContent }) => textContent)
    .join(" ")
    .trim();

interface SettingsProps {
  readonly components: Implementation;
  readonly high: boolean;
}

/** A page of settings, as a project would write it. */
function Settings({ components, high }: SettingsProps) {
  const [name, setName] = useState("api");
  return createElement(
    Fragment,
    null,
    high && tall(),
    element(components.Field, {
      label: "Name",
      children: element(components.TextInput, { value: name, onValueChange: setName }),
    }),
    labelled(components, "Region"),
    element(components.SaveBar, {
      items: name === "api" ? [] : [{ id: "name", label: "Name", before: "api", after: name }],
      onSave: () => {},
      onDiscard: () => setName("api"),
    }),
  );
}

const settings = (high: boolean) => (_: ReactElement, components: Implementation) =>
  createElement(Settings, { components, high });

export const saveBarSuite = defineSuite(saveBar, {
  base,
  samples: { error: "The server did not answer. Try again.", action: "Save and restart" },
  reach: {
    rest: { props: { items: [change, ...many] } },
    before: { props: { items: [{ id: "a", label: long, before: long, after: long }] } },
    arrow: { props: { items: [change] } },
    after: { props: { items: [{ id: "a", label: "Owner", after: "" }] } },
  },
  without: { after: { props: { items: [{ id: "a", label: "Owner", before: "Ada" }] } } },
  checks: {
    presence: {
      requires: "is there only while there are changes, and says so when it comes",
      async run(target) {
        const { update } = await mount(target, "SaveBar", { ...base, items: [] });
        expect(findParts(saveBar, "root"), "without changes").toEqual([]);
        expect(heard(), "what is read without changes").toBe("");
        // Another one, of a library, can be left on the page from before.
        const region = document.querySelector(
          `[${stageName}] :is([role=status], [aria-live=polite])`,
        );
        await update(base);
        expect(findParts(saveBar, "root").length, "with a change").toBe(1);
        expect(heard(), "what is read with a change").not.toBe("");
        expect(region?.textContent ?? "", "what was there before to read it").not.toBe("");
        await update({ ...base, items: [] });
        expect(findParts(saveBar, "root"), "after it is saved").toEqual([]);
        expect(heard(), "what is read after it is saved").toBe("");
      },
    },
    words: {
      requires: "is a region that is named by the number of changes, and shows the first three",
      async run(target) {
        await mount(target, "SaveBar", { ...base, items: [change, ...many] });
        const root = getPart(saveBar, "root");
        expect(root).toHaveRole("region");
        expect(root).toHaveAccessibleName(expect.stringContaining("5"));
        const labels = findParts(saveBar, "label").map(({ textContent }) => textContent);
        expect(labels, "the changes").toEqual(["Name", "Region", "Disk"]);
        expect(getPart(saveBar, "rest").textContent, "the others").toContain("2");
        expect(getPart(saveBar, "before").textContent, "what it was").toBe("api");
        expect(getPart(saveBar, "after").textContent, "what it will be").toBe("api-gateway");
      },
    },
    empty: {
      requires: "says in words that a value was empty or will be",
      async run(target) {
        const items = [{ id: "owner", label: "Owner", before: "", after: "" }];
        await mount(target, "SaveBar", { ...base, items });
        expect(getPart(saveBar, "before").textContent, "what it was").not.toBe("");
        expect(getPart(saveBar, "after").textContent, "what it will be").not.toBe("");
      },
    },
    actions: {
      requires: "calls onSave or onDiscard once and gives nothing, and stays until it is saved",
      async run(target) {
        const saved = recorder();
        const discarded = recorder();
        const props = { ...base, onSave: saved.call, onDiscard: discarded.call };
        await mount(target, "SaveBar", props);
        await userEvent.click(save());
        expect([saved.values, discarded.values], "after Save").toEqual([[undefined], []]);
        await userEvent.click(discard());
        expect([saved.values, discarded.values], "after Discard").toEqual([
          [undefined],
          [undefined],
        ]);
        expect(findParts(saveBar, "root").length, "still there").toBe(1);
      },
    },
    form: {
      requires: "without onSave, sends the form it stands in",
      async run(target) {
        const sent = recorder<string>();
        const around = (tested: ReactElement) =>
          createElement(
            "form",
            {
              onSubmit: (event) => {
                event.preventDefault();
                sent.call("sent");
              },
            },
            tested,
          );
        await mount(target, "SaveBar", { ...base, onSave: undefined }, { around });
        await userEvent.click(discard());
        expect(sent.count, "sent by Discard").toBe(0);
        await userEvent.click(save());
        expect(sent.count, "sent by Save").toBe(1);
      },
    },
    busy: {
      requires: "while it is saving, keeps the focus, says so, and takes no press",
      async run(target) {
        const pressed = recorder();
        const props = { ...base, onSave: pressed.call, onDiscard: pressed.call };
        const { update } = await mount(target, "SaveBar", props);
        const before = heard();
        save().focus();
        await update({ ...props, busy: true });
        expect(document.activeElement, "the focus").toBe(save());
        expect(heard(), "what is read").not.toBe(before);
        await userEvent.keyboard("{Enter}");
        await userEvent.click(discard(), { force: true });
        expect(pressed.count, "presses while it is saving").toBe(0);
      },
    },
    error: {
      requires: "says at once why saving failed",
      async run(target) {
        const { update } = await mount(target, "SaveBar", { ...base, busy: true });
        await update({ ...base, error: "The server did not answer." });
        const error = getPart(saveBar, "error");
        expect(error).toHaveRole("alert");
        expect(error.textContent, "the reason").toBe("The server did not answer.");
      },
    },
    focus: {
      requires: "gives the focus back to the field that had it when it goes",
      async run(target) {
        await mount(target, "SaveBar", base, { around: settings(false) });
        await userEvent.fill(input("Name"), "gateway");
        await eventually(() => findParts(saveBar, "root").length, "bars").toBe(1);
        discard().focus();
        await userEvent.keyboard("{Enter}");
        await eventually(() => findParts(saveBar, "root").length, "bars that are left").toBe(0);
        await eventually(() => document.activeElement, "the focus").toBe(input("Name"));
      },
    },
    behind: {
      requires: "stays at the lower edge, and does not cover what has the focus",
      async run(target) {
        await mount(target, "SaveBar", base, { around: settings(true) });
        await userEvent.fill(input("Name"), "gateway");
        await eventually(() => findParts(saveBar, "root").length, "bars").toBe(1);
        scrollTo(0, 0);
        await settled();
        const edge = getPart(saveBar, "root").getBoundingClientRect();
        expect(Math.round(edge.bottom), "the lower edge").toBe(innerHeight);
        for (const label of ["Region", "Name"]) {
          // As far down as it goes while the browser still counts it as visible.
          const field = input(label) as HTMLElement;
          scrollBy(0, field.getBoundingClientRect().bottom - innerHeight);
          field.blur();
          field.focus();
          await settled();
          const place = field.getBoundingClientRect();
          const { top } = getPart(saveBar, "root").getBoundingClientRect();
          expect(hasFocus(field), `${focused()} has the focus`).toBe(true);
          expect(place.bottom, `the lower edge of ${label}`).toBeLessThanOrEqual(top + 1);
        }
      },
    },
  },
});
