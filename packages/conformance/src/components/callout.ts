import { type CalloutProps, callout } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { landingCheck } from "../shared/overlays.ts";
import { defineSuite, recorder } from "../suite.ts";

const base: CalloutProps = { children: "The certificate ends in 9 days." };

const close = () => getPart(callout, "close").querySelector("button") as HTMLElement;

export const calloutSuite = defineSuite(callout, {
  base,
  samples: { title: "Renew the certificate", onRemove: () => {} },
  checks: {
    urgency: {
      requires: "is read at once when something is wrong, and in its turn otherwise",
      async run(target) {
        for (const status of Object.keys(callout.props.status.values)) {
          await mount(target, "Callout", { ...base, status });
          const role = status === "danger" ? "alert" : "status";
          expect(getPart(callout, "root"), `status="${status}"`).toHaveRole(role);
        }
      },
    },
    status: {
      requires: "says the status in words, not only with a colour or a shape",
      async run(target) {
        for (const status of Object.keys(callout.props.status.values)) {
          await mount(target, "Callout", { ...base, status });
          const mark = getPart(callout, "mark").querySelector("svg") as SVGSVGElement;
          expect(mark, `the icon for ${status}`).toHaveRole("img");
          expect(mark, `the icon for ${status}`).toHaveAccessibleName();
        }
      },
    },
    remove: {
      requires: "calls onRemove once and gives nothing, and stays until the project leaves it out",
      async run(target) {
        const removed = recorder();
        await mount(target, "Callout", { ...base, onRemove: removed.call });
        expect(close(), "the button").toHaveAccessibleName();
        await userEvent.click(close());
        expect(removed.values, "what onRemove gave").toEqual([undefined]);
        await settled();
        expect(findParts(callout, "root").length, "still there").toBe(1);
      },
    },
    focus: landingCheck(callout, (leave) => ({ ...base, onRemove: leave }), close),
  },
});
