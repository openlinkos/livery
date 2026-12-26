import { factList } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { findParts, getPart, mount } from "../mount.ts";
import { spoken } from "../shared/spoken.ts";
import { defineSuite } from "../suite.ts";

const base = {
  items: [
    { id: "address", label: "Address", value: "10.0.0.4" },
    { id: "owner", label: "Owner", value: "Ada Lin" },
  ],
};
const missing = { id: "backup", label: "Last backup" };
const withMissing = { items: [...base.items, missing] };

const texts = (part: "label" | "value") => findParts(factList, part).map(spoken);

export const factListSuite = defineSuite(factList, {
  base,
  reach: {
    empty: { props: withMissing },
    placeholder: { props: { ...withMissing, busy: true } },
  },
  checks: {
    semantics: {
      requires: "is a list of terms, each followed by its value",
      async run(target) {
        await mount(target, "FactList", base);
        expect(getPart(factList, "root").tagName).toBe("DL");
        expect(texts("label"), "names").toEqual(["Address", "Owner"]);
        expect(texts("value"), "values").toEqual(["10.0.0.4", "Ada Lin"]);
        for (const label of findParts(factList, "label")) {
          expect(label.tagName, "element of a name").toBe("DT");
          expect(label.nextElementSibling?.tagName, "element after a name").toBe("DD");
        }
      },
    },
    missing: {
      requires: "says so in words when a value is missing, and shows 0 as a value",
      async run(target) {
        const items = [undefined, null, "", 0].map((value, index) => ({
          id: String(index),
          label: "Sessions",
          value,
        }));
        await mount(target, "FactList", { items });
        const [first, second, third, zero] = texts("value");
        expect(first, "words for undefined").toBeTruthy();
        expect(second, "words for null").toBe(first);
        expect(third, "words for an empty text").toBe(first);
        expect(zero, "zero").toBe("0");
      },
    },
    loading: {
      requires:
        "while busy says so, keeps what is known, and does not say that the rest is missing",
      async run(target) {
        const { update } = await mount(target, "FactList", { ...withMissing, busy: true });
        const root = getPart(factList, "root");
        expect(root.getAttribute("aria-busy"), "aria-busy").toBe("true");
        expect(texts("value"), "values while busy").toEqual(["10.0.0.4", "Ada Lin", ""]);
        const { height } = root.getBoundingClientRect();
        await update({ items: [...base.items, { ...missing, value: "Today" }] });
        expect(root.getAttribute("aria-busy"), "aria-busy afterwards").toBeNull();
        const later = root.getBoundingClientRect().height;
        expect(Math.abs(later - height), "height afterwards").toBeLessThan(1);
      },
    },
  },
});
