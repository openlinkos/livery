import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Compared, compareWiring, doubtOf } from "../cli/src/compare.ts";
import { draftOf } from "../cli/src/flows.ts";
import { type Gathered, gather, type Submit } from "../cli/src/gather.ts";
import { entered, walkAll } from "../cli/src/record.ts";
import { summaryOf } from "../cli/src/summary.ts";
import { formsServed } from "./forms/app.ts";
import { answers, looks } from "./forms/rounds.ts";
import { lendPlaywright } from "./record/app.ts";

let root: string;
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "livery-ticks-"));
  lendPlaywright(root);
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

/** Goes through these pages, each as the kind of page that it is in the interface before. */
const seenOn = (first: Record<string, string>, before?: Gathered) => {
  const sent = before?.submits.filter((one) => one.effect);
  const wishes = { source: [], style: [], first, ...(sent && { sent }) };
  return formsServed(root, (url) => gather(root, { ...wishes, url }), { isAlone: true });
};

const added = "POST /api/rounds with name, note, places";
const sentOf = (one?: Submit) => one?.why ?? (one?.effect?.sends.join() || one?.effect?.says);
const needed = (one?: Submit) => one?.ticks?.filter((it) => it.isNeeded).map((it) => it.of);

describe("a form in which something has to be ticked", () => {
  let gathered: Gathered;
  beforeAll(async () => {
    const pages = looks.flatMap((look) => answers.map((one) => `/round-${look}-${one}`));
    gathered = await seenOn(Object.fromEntries(pages.map((one) => [one, one])));
  }, 300_000);
  const of = (look: string, answer: string) =>
    gathered.submits.find((one) => one.shape === `/round-${look}-${answer}`);

  it.each(looks)("is sent, and it is known that it needs a tick: %s", (look) => {
    for (const answer of ["words", "nothing", "off"]) {
      const submit = of(look, answer);
      expect(sentOf(submit), answer).toBe(added);
      expect(needed(submit), answer).toEqual([look === "moved" ? "Places there are" : "Places"]);
      // Nothing beside the button of the form sends anything while it is filled in.
      expect(submit?.effect?.typing.sends, answer).toEqual([]);
    }
    expect(of(look, "nothing")?.silent).toBe(true);
    expect(of(look, "words")?.silent).toBe(false);
  });

  it.each(looks)("is not said to need one when it goes out without: %s", (look) => {
    const submit = of(look, "sent");
    expect(sentOf(submit)).toMatch(/^POST \/api\/rounds with name, note/);
    const lists = look === "moved" ? 2 : 1;
    expect(submit?.ticks?.map((one) => one.isNeeded)).toEqual(Array(lists).fill(false));
  });

  it("is filled in without a press on a button that takes something away", () => {
    expect(gathered.held.after).toEqual(["POST /api/rounds"]);
  });
});

it("ticks something in a dialog without a form, whose button says how many are ticked", async () => {
  const gathered = await seenOn({ "/round-dialog": "/round-dialog" });
  const [submit] = gathered.submits;
  expect(sentOf(submit)).toBe("POST /api/places with places");
  expect(needed(submit)).toEqual(["Places near by"]);
  expect(submit?.button).toBe("Add places (0)");
  // Whoever does the same finds the button by the name that it has then.
  expect(submit?.steps).toEqual([{ press: "Mill" }, "Add places (1)"]);
}, 120_000);

it("presses the label of a box that is drawn over, and goes on with the next list", async () => {
  const { submits } = await seenOn({ "/round-label": "/round-label", "/round-two": "/round-two" });
  for (const one of submits) {
    expect(sentOf(one), one.shape).toBe("POST /api/rounds");
    expect(needed(one), one.shape).toEqual(["Places"]);
  }
  expect(submits).toHaveLength(2);
}, 120_000);

it("closes the list of a field that takes several, which lies over the button", async () => {
  const { submits } = await seenOn({ "/round-several": "/round-several" });
  expect(submits.map(sentOf)).toEqual(["POST /api/rounds with places"]);
}, 120_000);

it("names the control in which nothing could be ticked", async () => {
  const pages = ["/round-shut", "/round-empty", "/round-bare"];
  const { submits } = await seenOn(Object.fromEntries(pages.map((one) => [one, one])));
  const why = Object.fromEntries(submits.map((one) => [one.shape, doubtOf(one)]));
  const nothing = "nothing went out when the record was made, and";
  expect(why).toEqual({
    "/round-shut": `${nothing} nothing could be ticked in "Places": everything in it is switched off`,
    "/round-empty": `${nothing} nothing could be ticked in "Places": it is empty`,
    "/round-bare": `${nothing} "Mill" and 2 more beside it can be pressed, and no role says that they can be ticked`,
  });
}, 120_000);

describe("a form that needed something ticked, in another interface", () => {
  let old: Gathered;
  beforeAll(async () => {
    old = await seenOn({ "/round-table-words": "/rounds" });
  }, 120_000);
  const comparedWith = (before: Gathered, now: Gathered) => {
    const result: Compared = {
      there: { wiring: 0, flows: 0, facts: 0 },
      items: [],
      differences: [],
    };
    compareWiring(summaryOf(before), summaryOf(now), result);
    return result;
  };
  const nowAs = (page: string) => seenOn({ [page]: "/rounds" }, old);

  it("is sent with the same ticked, whatever the list is made of now", async () => {
    for (const look of ["boxes", "drawn", "moved"]) {
      const now = await nowAs(`/round-${look}-words`);
      const { items } = comparedWith(old, now);
      expect(
        items.map((one) => one.what),
        look,
      ).toEqual([]);
      expect(now.submits[0]?.steps, look).toContainEqual({ press: "North quay" });
    }
  }, 240_000);

  it("is lost when it goes out with nothing ticked now", async () => {
    const now = await nowAs("/round-boxes-sent");
    const { items } = comparedWith(old, now);
    expect(items.map((one) => [one.state, one.what])).toEqual([
      [
        "gone",
        '"Add round" of "New round" went out only with something ticked in "Places", and goes out with nothing ticked now',
      ],
    ]);
    // The other way round nothing is lost.
    const strict = await nowAs("/round-boxes-words");
    const back = comparedWith(now, strict);
    expect(back.items).toEqual([]);
    expect(back.differences).toContain(
      '"Add round" of "New round" goes out only with something ticked in "Places" now',
    );
    // A record of an earlier version does not say what a form needs.
    const early = { ...old, submits: old.submits.map(({ ticks: _, ...one }) => one) };
    expect(comparedWith(early, now)).toMatchObject({ items: [], differences: [] });
  }, 120_000);

  it("is told with the control that has stopped it, when it cannot be sent", async () => {
    const { items } = comparedWith(old, await nowAs("/round-shut"));
    const sends = items.find((one) => one.cause?.kind === "sends");
    expect(sends?.what).toContain(
      'the page said "Choose at least one place.". Nothing could be ticked in "Places": everything in it is switched off',
    );
  }, 120_000);

  it("can be sent by the steps that were written down", async () => {
    // Without the places the one record of a list would be a flow too.
    const { flows } = draftOf({ ...old, places: [] });
    const walkedOn = (start: string) =>
      formsServed(root, async (url) => {
        const now = { flows: flows.map((one) => ({ ...one, start })) };
        const { done } = await entered(root, url, (enter, below) => walkAll(enter, below, now));
        return done.map((one) => one.why ?? one.width);
      });
    expect(await walkedOn("/round-table-words")).toEqual([1440, 390]);
    expect(await walkedOn("/round-boxes-words")).toEqual([1440, 390]);
  }, 120_000);
});
