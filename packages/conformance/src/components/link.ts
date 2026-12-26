import { link } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { getPart, mount } from "../mount.ts";
import { defineSuite } from "../suite.ts";

const base = { children: "api-gateway", href: "#conformance" };

export const linkSuite = defineSuite(link, {
  base,
  checks: {
    semantics: {
      requires: "is a link named by its words, reached with Tab",
      async run(target) {
        await mount(target, "Link", base);
        const root = getPart(link, "root");
        expect(root).toHaveRole("link");
        expect(root).toHaveAccessibleName("api-gateway");
        expect(root.getAttribute("href")).toBe(base.href);
        expect(root.getAttribute("target")).toBeNull();
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(root);
      },
    },
    external: {
      requires: "when external, opens a new tab that cannot reach back, and says so in its name",
      async run(target) {
        await mount(target, "Link", { ...base, external: true });
        const root = getPart(link, "root");
        expect(root.getAttribute("target")).toBe("_blank");
        expect(root.getAttribute("rel")).toContain("noopener");
        expect(root).toHaveAccessibleName(/^api-gateway.+/);
      },
    },
  },
});
