import { identity } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { type Around, findParts, getPart, mount } from "../mount.ts";
import { spoken } from "../shared/spoken.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const base = { label: "Ada Lin" };

/** The smallest picture there is: one transparent pixel. */
const picture = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const loaded = () => poll(() => findParts(identity, "picture").length).toBe(1);

const root = () => getPart(identity, "root");
const mark = () => getPart(identity, "mark");

export const identitySuite = defineSuite(identity, {
  base,
  samples: { description: "ada@example.com" },
  reach: { picture: { props: { picture }, act: loaded } },
  checks: {
    spoken: {
      requires:
        "reads the name once, says of an agent and a machine what they are, and does not read the initials",
      async run(target) {
        for (const [kind, read] of [
          ["person", /^Ada Lin$/],
          ["thing", /^Ada Lin$/],
          ["nobody", /^Ada Lin$/],
          ["agent", /^\S+ Ada Lin$/],
          ["machine", /^\S+ Ada Lin$/],
        ] as const) {
          for (const markOnly of [false, true]) {
            await mount(target, "Identity", { ...base, kind, markOnly });
            expect(spoken(root()), `${kind}${markOnly ? ", only the mark" : ""}`).toMatch(read);
          }
        }
        await mount(target, "Identity", { ...base, picture });
        await loaded();
        expect(spoken(root()), "with a picture").toBe("Ada Lin");
      },
    },
    initials: {
      requires: "shows the initials of a name in any writing, whole characters only",
      async run(target) {
        for (const [label, initials] of [
          ["Ada Lin", "AL"],
          ["Ada Maria von Lin", "AL"],
          ["ops-bot@example.com", "O"],
          ["周晓雨", "周"],
          ["émile", "É"],
          ["(archived) Ada", "AA"],
        ]) {
          await mount(target, "Identity", { label });
          expect(mark().textContent, label).toBe(initials);
        }
        await mount(target, "Identity", { label: "👩‍💻 …" });
        expect(mark().textContent, "a name without letters").toBe("");
        expect(mark().querySelector("svg"), "icon for a name without letters").not.toBeNull();
      },
    },
    fallback: {
      requires: "shows the initials while there is no picture, or when it cannot be loaded",
      async run(target) {
        await mount(target, "Identity", { ...base, picture: "data:image/gif;base64,nothing" });
        expect(mark().textContent, "at once").toBe("AL");
        await new Promise((resolve) => setTimeout(resolve, 100));
        expect(findParts(identity, "picture"), "a broken picture").toHaveLength(0);
        expect(mark().textContent, "when it cannot be loaded").toBe("AL");
      },
    },
    column: {
      requires: "keeps its name in a column of a table, however little room the table has",
      async run(target) {
        const name = "Maximiliane Featherstone-Wolkenstein";
        const width = async (around: Around) => {
          await mount(
            target,
            "Identity",
            { ...base, label: name, description: "Owner" },
            { around },
          );
          return getPart(identity, "label").getBoundingClientRect().width;
        };
        const whole = await width((element) => element);
        const cell = createElement("td", { key: 2 }, "a long text that stands beside it");
        const nowrap = { whiteSpace: "nowrap", overflow: "hidden" } as const;
        const squeezed = await width((element) =>
          createElement(
            "div",
            { style: { inlineSize: 100, overflow: "auto" } },
            createElement(
              "table",
              null,
              createElement(
                "tbody",
                null,
                createElement(
                  "tr",
                  { style: nowrap },
                  createElement("td", { style: { overflow: "hidden" } }, element),
                  cell,
                ),
              ),
            ),
          ),
        );
        expect(squeezed, "width of the name").toBeCloseTo(whole, 0);
      },
    },
    link: {
      requires: "with an address is a link named by the name, also when only the mark is shown",
      async run(target) {
        for (const markOnly of [false, true]) {
          await mount(target, "Identity", { ...base, markOnly, href: "#ada", description: "SRE" });
          const links = root().querySelectorAll("a");
          expect(links, "links").toHaveLength(1);
          expect(links[0]).toHaveAccessibleName("Ada Lin");
          expect(links[0]?.getAttribute("href")).toBe("#ada");
        }
      },
    },
  },
});
