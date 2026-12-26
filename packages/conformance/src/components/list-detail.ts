import type { Implementation } from "@openlinkos/livery-spec";
import { type ListDetailProps, listDetail } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { type AnyProps, findParts, getPart, mount, settled } from "../mount.ts";
import { room } from "../shared/boxes.ts";
import { buttonNamed, opener } from "../shared/overlays.ts";
import { defineSuite, recorder } from "../suite.ts";

const list = (components: Implementation) =>
  createElement("div", null, opener(components, "depot-sync"), opener(components, "tracking-api"));

const base = {
  label: "Alert of depot-sync",
  children: "depot-sync",
  onClose: () => {},
} satisfies ListDetailProps;
const wide = room(1000);

const part = (name: "list" | "detail") => getPart(listDetail, name);
const back = () => getPart(listDetail, "back").querySelector("button") as HTMLElement;

export const listDetailSuite = defineSuite(listDetail, {
  base,
  apart: { listWidth: { props: { detail: "No answer for 11 minutes." }, around: wide } },
  samples: { detail: "No answer for 11 minutes.", empty: "Pick an alert." },
  reach: { nothing: { props: { empty: "Pick an alert.", detail: undefined } } },
  checks: {
    beside: {
      requires: "with room shows both beside each other, in the order of the text",
      async run(target) {
        for (const dir of ["ltr", "rtl"] as const) {
          const props = { ...base, detail: "No answer" };
          await mount(target, "ListDetail", props, { around: room(1000, dir) });
          const [first, second] = [part("list"), part("detail")].map((one) =>
            one.getBoundingClientRect(),
          ) as [DOMRect, DOMRect];
          const apart = dir === "ltr" ? second.left - first.right : first.left - second.right;
          expect(apart, `${dir}, the detail after the list`).toBeGreaterThan(0);
          expect(back().checkVisibility(), `${dir}, a way back that nobody needs`).toBe(false);
        }
      },
    },
    line: {
      requires: "takes all the room there is, also in a line with other things",
      async run(target) {
        const row = { display: "flex", inlineSize: 600 };
        await mount(target, "ListDetail", base, {
          around: (element) => createElement("div", { style: row }, element),
        });
        expect(getPart(listDetail, "root").clientWidth, "width").toBe(600);
      },
    },
    alone: {
      requires: "without room shows only one of them, with a way back to the list",
      async run(target) {
        const closed = recorder();
        const props = { ...base, onClose: closed.call };
        const { update } = await mount(target, "ListDetail", props, { around: room(500) });
        expect(part("list").checkVisibility(), "the list, with nothing picked").toBe(true);
        await update({ ...props, detail: "No answer" });
        await settled();
        expect(part("list").checkVisibility(), "the list behind the detail").toBe(false);
        expect(back(), "the way back").toHaveAccessibleName();
        await userEvent.click(back());
        expect(closed.values, "what onClose gave").toEqual([undefined]);
      },
    },
    focus: {
      requires:
        "leaves the focus in the list beside it, and takes it along when one takes the place of the other",
      async run(target) {
        const start = async (width: number) => {
          const props: AnyProps = { ...base, children: list(target.components) };
          const { update } = await mount(target, "ListDetail", props, { around: room(width) });
          await userEvent.click(buttonNamed("tracking-api"));
          await update({ ...props, label: "Alert of tracking-api", detail: "Slow" });
          await settled();
          return () => update(props);
        };
        await start(1000);
        expect(document.activeElement, "with room").toBe(buttonNamed("tracking-api"));
        expect(document.querySelector('[role="status"]')?.textContent, "announced").toBe(
          "Alert of tracking-api",
        );
        const close = await start(500);
        expect(document.activeElement, "without room").toBe(part("detail"));
        await userEvent.click(back());
        await close();
        await settled();
        expect(document.activeElement, "back in the list").toBe(buttonNamed("tracking-api"));
      },
    },
    scrolling: {
      requires: "scrolls a long detail apart from the list, and begins another one at its top",
      async run(target) {
        const long = (name: string) => [
          opener(target.components, name),
          createElement("div", { key: "long", style: { blockSize: 3000 } }),
        ];
        const props = { ...base, detail: long("First") };
        const { update } = await mount(target, "ListDetail", props, { around: wide });
        const detail = part("detail");
        expect(detail.getBoundingClientRect().height, "height").toBeLessThanOrEqual(
          window.innerHeight,
        );
        detail.scrollTop = 500;
        expect(detail.scrollTop, "it scrolls").toBe(500);
        await update({ ...props, label: "Alert of tracking-api", detail: long("Second") });
        await settled();
        expect(part("detail").scrollTop, "another one").toBe(0);
      },
    },
    empty: {
      requires: "gives the list all the room while nothing is picked and nothing is said about it",
      async run(target) {
        await mount(target, "ListDetail", base, { around: wide });
        expect(findParts(listDetail, "nothing").length, "without `empty`").toBe(0);
        expect(part("list").getBoundingClientRect().width, "width of the list").toBeCloseTo(
          getPart(listDetail, "root").getBoundingClientRect().width,
          0,
        );
      },
    },
  },
});
