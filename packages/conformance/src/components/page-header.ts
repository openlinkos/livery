import { pageHeader } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { findParts, getPart, mount } from "../mount.ts";
import { room } from "../shared/boxes.ts";
import { defineSuite } from "../suite.ts";

const base = { title: "Machines" };
const button = (inlineSize?: number) =>
  createElement("button", { type: "button", style: { inlineSize } }, "Add");

export const pageHeaderSuite = defineSuite(pageHeader, {
  base,
  samples: { description: "12 machines, 3 of them offline", actions: button() },
  checks: {
    heading: {
      requires: "has the title as the only heading of level 1, and nothing else in it",
      async run(target) {
        const props = { ...base, statusLabel: "Up", icon: "machine", description: "12 machines" };
        await mount(target, "PageHeader", props);
        const headings = getPart(pageHeader, "root").querySelectorAll("h1, h2, h3, h4, h5, h6");
        expect(headings, "headings").toHaveLength(1);
        expect(headings[0]?.localName).toBe("h1");
        expect(headings[0], "the name of the page").toHaveAccessibleName(base.title);
      },
    },
    order: {
      requires: "is read as it is seen: the path, the title, the facts, the actions, the tabs",
      async run(target) {
        const props = {
          ...base,
          tabs: "tabs",
          actions: "actions",
          description: "facts",
          breadcrumb: "path",
          statusLabel: "Up",
        };
        await mount(target, "PageHeader", props);
        const words = getPart(pageHeader, "root").textContent;
        expect(words, "what is read").toBe("pathMachinesUpfactsactionstabs");
        const top = (part: "breadcrumb" | "title" | "description" | "tabs") =>
          getPart(pageHeader, part).getBoundingClientRect().top;
        expect(top("title"), "the title").toBeGreaterThan(top("breadcrumb"));
        expect(top("description"), "the facts").toBeGreaterThan(top("title"));
        expect(top("tabs"), "the tabs").toBeGreaterThan(top("description"));
      },
    },
    words: {
      requires: "leaves the words enough room beside the actions, and puts these below otherwise",
      async run(target) {
        const long = "Wiederherstellungsschlüssel und Benachrichtigungen";
        const props = { ...base, title: long, actions: button(200) };
        const beside = async (width: number) => {
          await mount(target, "PageHeader", props, { around: room(width) });
          const words = getPart(pageHeader, "words").getBoundingClientRect();
          const { left, top } = getPart(pageHeader, "actions").getBoundingClientRect();
          expect(words.width, `room for the words at ${width} pixels`).toBeGreaterThan(180);
          return left >= words.right && top < words.bottom;
        };
        expect(await beside(640), "beside each other at 640 pixels").toBe(true);
        expect(await beside(320), "beside each other at 320 pixels").toBe(false);
      },
    },
    status: {
      requires: "shows the condition in a word and a mark, and nothing without a word",
      async run(target) {
        for (const status of Object.keys(pageHeader.props.status.values)) {
          await mount(target, "PageHeader", { ...base, status, statusLabel: "Paused" });
          const badge = getPart(pageHeader, "badge");
          expect(badge.textContent, status).toBe("Paused");
          expect(badge.querySelector("svg"), `mark of ${status}`).not.toBeNull();
        }
        await mount(target, "PageHeader", base);
        expect(findParts(pageHeader, "badge"), "badges without a word").toHaveLength(0);
      },
    },
  },
});
