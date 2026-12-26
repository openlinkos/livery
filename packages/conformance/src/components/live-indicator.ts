import type { Implementation } from "@openlinkos/livery-spec";
import { type LiveIndicatorProps, liveIndicator, time } from "@openlinkos/livery-spec";
import { createElement, Fragment, type ReactElement, useState } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { buttonNamed, element, eventually, hasFocus, opener } from "../shared/overlays.ts";
import { defineSuite, recorder } from "../suite.ts";

const since = "2026-03-01T14:02:00Z";
const words = () => getPart(liveIndicator, "condition").textContent;
const retry = () => getPart(liveIndicator, "actions").querySelector("button") as HTMLElement;

interface PageProps {
  readonly components: Implementation;
}

/** A page that is live again as soon as a person asks for it. */
function Page({ components }: PageProps) {
  const [stale, setStale] = useState(true);
  return createElement(
    Fragment,
    null,
    element(components.LiveIndicator, { stale, onRetry: () => setStale(false) }),
    opener(components, "After"),
  );
}

export const liveIndicatorSuite = defineSuite(liveIndicator, {
  base: {},
  samples: { since, onRetry: () => {} },
  checks: {
    words: {
      requires: "says how it is in words, and lets them be read in their turn when they change",
      async run(target) {
        const said = new Set<string | null>();
        const { update } = await mount(target, "LiveIndicator", {});
        const condition = getPart(liveIndicator, "condition");
        expect(condition).toHaveRole("status");
        said.add(words());
        await update({ stale: true });
        said.add(words());
        await update({ stale: true, busy: true });
        said.add(words());
        expect([...said].every(Boolean), "words each time").toBe(true);
        expect(said.size, "different words").toBe(3);
        expect(getPart(liveIndicator, "condition"), "the place they are read from").toBe(condition);
        expect(condition.querySelector("button"), "a button that is read as well").toBe(null);
      },
    },
    quiet: {
      requires: "says nothing while the page stays live",
      async run(target) {
        const { update } = await mount(target, "LiveIndicator", { since });
        const before = words();
        await update({ since: "2026-03-01T14:03:00Z" });
        expect(words(), "the words after new data").toBe(before);
      },
    },
    time: {
      requires:
        "says with a `Time` when the last data came, beside what is read out, because it goes on changing",
      async run(target) {
        await mount(target, "LiveIndicator", { stale: true, since });
        const part = getPart(liveIndicator, "time");
        const shown = getPart(time, "root") as HTMLTimeElement;
        expect(part.contains(shown), "the `Time` in its place").toBe(true);
        expect(shown.dateTime, "for machines").toBe(since);
        expect(part.textContent.replace(shown.textContent, "").trim(), "words around it").not.toBe(
          "",
        );
        expect(shown.closest('[role="status"]'), "what it is read out with").toBeNull();
      },
    },
    retry: {
      requires: "calls onRetry once and gives nothing, and not while it is connecting",
      async run(target) {
        const tried = recorder();
        const props: LiveIndicatorProps = { stale: true, onRetry: tried.call };
        const { update } = await mount(target, "LiveIndicator", props);
        await userEvent.click(retry());
        expect(tried.values, "what onRetry gave").toEqual([undefined]);
        const button = retry();
        button.focus();
        await update({ ...props, busy: true });
        expect(document.activeElement, "the focus while it is connecting").toBe(button);
        await userEvent.keyboard("{Enter}");
        expect(tried.count, "tries").toBe(1);
      },
    },
    focus: {
      requires: "keeps the focus in it when the page is live again and the button goes",
      async run(target) {
        await mount(
          target,
          "LiveIndicator",
          {},
          {
            around: (_: ReactElement, components) => createElement(Page, { components }),
          },
        );
        retry().focus();
        await userEvent.keyboard("{Enter}");
        await eventually(() => findParts(liveIndicator, "actions").length, "buttons").toBe(0);
        const root = getPart(liveIndicator, "root");
        await eventually(() => hasFocus(root), "the focus in it").toBe(true);
        await userEvent.tab();
        expect(document.activeElement, "the focus after Tab").toBe(buttonNamed("After"));
      },
    },
  },
});
