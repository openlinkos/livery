import { emptyState, skeleton, timeline } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { defineSuite, recorder } from "../suite.ts";

const deployed = {
  id: "deployed",
  label: "Deployed v2.14.0",
  at: "2026-03-01T14:05:00Z",
  status: "success",
} as const;
const failed = { id: "failed", label: "Backup failed", status: "danger" } as const;
const base = { items: [deployed, { id: "created", label: "Created" }] };

const entries = () => findParts(timeline, "entry");

export const timelineSuite = defineSuite(timeline, {
  base,
  reach: {
    list: {},
    by: { props: { items: [{ ...deployed, by: { label: "Ada Lin" } }] } },
    day: {},
    time: {},
    description: { props: { items: [{ ...deployed, description: "From main." }] } },
    unread: { props: { items: [{ ...deployed, unread: true }, failed] } },
  },
  without: {
    list: { props: { items: [] } },
    day: { props: { items: [] } },
    time: { props: { items: [failed] } },
  },
  checks: {
    list: {
      requires: "is a list with an entry for each thing that happened, in the order given",
      async run(target) {
        await mount(target, "Timeline", { items: [deployed, failed] });
        expect(getPart(timeline, "list")).toHaveRole("list");
        for (const entry of entries()) expect(entry, "entry").toHaveRole("listitem");
        const words = findParts(timeline, "label").map((label) => label.textContent);
        expect(words, "order").toEqual(["Deployed v2.14.0", "Backup failed"]);
      },
    },
    marks: {
      requires:
        "marks every status with an icon of its own, prefers the icon of the entry, and does not read either",
      async run(target) {
        const statuses = ["neutral", "info", "success", "warning", "danger"] as const;
        await mount(target, "Timeline", {
          items: [
            ...statuses.map((status) => ({ id: status, label: status, status })),
            { id: "icon", label: "icon", status: "danger", icon: "branch" },
            { id: "none", label: "none" },
          ],
        });
        const marks = findParts(timeline, "mark");
        const drawings = marks.map((mark) => mark.querySelector("svg")?.innerHTML ?? "");
        expect(new Set(drawings.slice(0, 6)).size, "different marks").toBe(6);
        expect(drawings[6], "mark without icon and status").toBe("");
        for (const mark of marks) {
          expect(mark.closest('[aria-hidden="true"]'), "hidden from screen readers").not.toBeNull();
        }
      },
    },
    time: {
      requires:
        "gives machines the exact time, people the time in their zone, and never “Invalid Date”",
      async run(target) {
        const items = [deployed, { ...deployed, id: "broken", at: "yesterday" }];
        await mount(target, "Timeline", { items });
        const [first, second] = findParts(timeline, "time").map((part) =>
          part.querySelector("time"),
        );
        expect(first?.getAttribute("datetime"), "datetime").toBe(deployed.at);
        const { hour, minute } = Object.fromEntries(
          new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" })
            .formatToParts(new Date(deployed.at))
            .map(({ type, value }) => [type, value]),
        );
        expect(first?.textContent, "time of day").toContain(`${hour}:${minute}`);
        expect(second?.textContent, "a time that is none").toBe("yesterday");
      },
    },
    days: {
      requires: "names every day once, above the first entry of it, and says today and yesterday",
      async run(target) {
        const now = new Date();
        const on = (days: number, hour: number) =>
          new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour).toISOString();
        const longAgo = new Date(2020, 11, 24, 11).toISOString();
        const at = [on(0, 12), on(0, 11), on(-1, 11), longAgo, "2020-12-24"];
        await mount(target, "Timeline", {
          items: at.map((moment) => ({ id: moment, label: "Restarted", at: moment })),
        });
        const days = entries().map((entry) => {
          const day = findParts(timeline, "day").find((part) => entry.contains(part));
          return day?.textContent;
        });
        const said = ["Today", undefined, "Yesterday", "Thu, Dec 24, 2020", undefined];
        expect(days, "days").toEqual(said);
        expect(findParts(timeline, "time"), "times, without that of a whole day").toHaveLength(4);
      },
    },
    unread: {
      requires: "says of an unread entry that it is new, and only of that one",
      async run(target) {
        await mount(target, "Timeline", { items: [{ ...deployed, unread: true }, failed] });
        const [first, second] = findParts(timeline, "label");
        const before = first?.textContent.split(deployed.label)[0] ?? "";
        expect(before.trim(), "words before an unread entry").not.toBe("");
        expect(second?.textContent, "a read entry").toBe(failed.label);
      },
    },
    link: {
      requires: "makes the label of an entry with an address a link, named by the label",
      async run(target) {
        const items = [{ ...deployed, href: "#log", unread: true, by: { label: "Ada Lin" } }];
        await mount(target, "Timeline", { items });
        const links = getPart(timeline, "root").querySelectorAll("a");
        expect(links, "links").toHaveLength(1);
        expect(links[0]).toHaveAccessibleName(deployed.label);
        expect(links[0]?.getAttribute("href")).toBe("#log");
      },
    },
    failing: {
      requires: "says why loading failed, keeps the entries it has, and tries again when asked",
      async run(target) {
        const retries = recorder<void>();
        const failing = { error: "The server did not answer.", onRetry: retries.call };
        const { update } = await mount(target, "Timeline", { ...base, ...failing });
        expect(getPart(timeline, "problem").textContent, "the problem").toContain(failing.error);
        expect(entries(), "entries under the problem").toHaveLength(base.items.length);
        await userEvent.click(getPart(timeline, "problem").querySelector("button") as Element);
        expect(retries.count, "after pressing the button").toBe(1);
        await update({ items: [], ...failing });
        const instead = getPart(emptyState, "root").textContent;
        expect(instead, "in the place of the entries").toContain(failing.error);
        expect(findParts(emptyState, "root"), "what stands there").toHaveLength(1);
      },
    },
    loading: {
      requires:
        "while busy says so, keeps the entries it has, and does not say that nothing happened",
      async run(target) {
        const { update } = await mount(target, "Timeline", { items: [], busy: true });
        const root = getPart(timeline, "root");
        expect(root.getAttribute("aria-busy"), "aria-busy").toBe("true");
        expect(findParts(emptyState, "root"), "“nothing” while busy").toHaveLength(0);
        expect(findParts(skeleton, "root"), "what keeps the place").toHaveLength(1);
        await update({ ...base, busy: true });
        expect(entries(), "entries while busy").toHaveLength(2);
        expect(findParts(skeleton, "root"), "what keeps the place of entries").toHaveLength(0);
        await update({ items: [] });
        expect(root.getAttribute("aria-busy"), "aria-busy afterwards").toBeNull();
        expect(getPart(emptyState, "root").textContent, "words when empty").not.toBe("");
      },
    },
  },
});
