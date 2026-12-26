import { type EmptyStateProps, emptyState, page } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { type Around, getPart, mount } from "../mount.ts";
import { landingCheck, opener } from "../shared/overlays.ts";
import { defineSuite, recorder } from "../suite.ts";

const base: EmptyStateProps = { reason: "nothing-yet", title: "No machines yet" };
const failed: EmptyStateProps = { reason: "failed", title: "The machines could not be loaded" };

/** On a page, with a head or without one. */
const onPage =
  (header?: string, brand?: string): Around =>
  (children, { Page }) => {
    const props = { header, brand, children };
    return createElement(Page, props);
  };

const reasons = Object.keys(emptyState.props.reason.values) as EmptyStateProps["reason"][];
const retry = () => getPart(emptyState, "actions").querySelector("button") as HTMLElement;

export const emptyStateSuite = defineSuite(emptyState, {
  base,
  samples: { icon: "machine", onRetry: () => {} },
  reach: { alone: { around: onPage() } },
  checks: {
    urgency: {
      requires: "is read at once when loading failed, and in its turn otherwise",
      async run(target) {
        for (const reason of reasons) {
          await mount(target, "EmptyState", { ...base, reason });
          const role = reason === "failed" ? "alert" : "status";
          expect(getPart(emptyState, "root"), `reason="${reason}"`).toHaveRole(role);
        }
      },
    },
    title: {
      requires: "is the title of a page that has no head, and no heading elsewhere",
      async run(target) {
        const title = () => getPart(emptyState, "title");
        await mount(target, "EmptyState", base, { around: onPage("Machines") });
        expect(title(), "under a head").not.toHaveRole("heading");
        await mount(target, "EmptyState", base, { around: onPage() });
        expect(title().tagName, "on a page without one").toBe("H1");
      },
    },
    start: {
      requires: "on a page without a head begins at the same edge as the name of the product",
      async run(target) {
        await mount(target, "EmptyState", base, { around: onPage(undefined, "Beacon") });
        const range = document.createRange();
        const startOf = (element: Element) => {
          range.selectNodeContents(element);
          return range.getBoundingClientRect().left;
        };
        const title = startOf(getPart(emptyState, "title"));
        expect(title, "start of the title").toBeCloseTo(startOf(getPart(page, "brand")), 0);
      },
    },
    icon: {
      requires: "has another icon for each reason, or the one it is given, and says it in no words",
      async run(target) {
        const drawn = async (props: Partial<EmptyStateProps>) => {
          await mount(target, "EmptyState", { ...base, ...props });
          const icon = getPart(emptyState, "mark").querySelector("svg") as SVGSVGElement;
          expect(icon.closest('[aria-hidden="true"]'), "hidden, as the title says it").not.toBe(
            null,
          );
          return icon.innerHTML;
        };
        const icons = new Set<string>();
        for (const reason of reasons) icons.add(await drawn({ reason }));
        expect(icons.size, "different icons").toBe(reasons.length);
        const own = await drawn({ reason: "failed", icon: "machine" });
        expect(own, "the icon it is given").toBe(await drawn({ icon: "machine" }));
        expect(icons.has(own), "the icon of a reason instead").toBe(false);
      },
    },
    retry: {
      requires: "offers to try again before anything else, and gives nothing",
      async run(target) {
        const tried = recorder();
        const actions = opener(target.components, "See the status");
        await mount(target, "EmptyState", { ...failed, actions, onRetry: tried.call });
        expect(retry(), "the first button").toHaveAccessibleName();
        expect(retry().textContent, "the first button").not.toBe("See the status");
        await userEvent.click(retry());
        expect(tried.values, "what onRetry gave").toEqual([undefined]);
      },
    },
    busy: {
      requires: "while it is tried again, keeps the focus on the button and takes no press",
      async run(target) {
        const tried = recorder();
        const props = { ...failed, onRetry: tried.call };
        const { update } = await mount(target, "EmptyState", props);
        retry().focus();
        await update({ ...props, busy: true });
        expect(document.activeElement, "the focus").toBe(retry());
        await userEvent.keyboard("{Enter}");
        expect(tried.count, "tries meanwhile").toBe(0);
      },
    },
    focus: landingCheck(emptyState, (leave) => ({ ...failed, onRetry: leave }), retry),
  },
});
