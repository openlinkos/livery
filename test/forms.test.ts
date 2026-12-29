import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Flow } from "../cli/src/flows.ts";
import { gather } from "../cli/src/gather.ts";
import { entered, walkAll } from "../cli/src/record.ts";
import { summaryOf } from "../cli/src/summary.ts";
import { formsServed } from "./forms/app.ts";
import { lendPlaywright } from "./record/app.ts";

let root: string;
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "livery-forms-"));
  lendPlaywright(root);
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

it("fills a form in until its button can be pressed, although the form does not say what it needs", async () => {
  const { submits } = await formsServed(root, (url) =>
    gather(root, { url, source: [], style: [] }),
  );
  const came = Object.fromEntries(
    submits
      .filter((one) => one.width === 1440)
      .map((one) => [one.shape, one.why ?? (one.effect?.sends.join() || one.effect?.says)]),
  );
  expect(came).toEqual({
    "/plan": "POST /api/plan with name, pump",
    "/order": "POST /api/order with pump, words",
    "/role": "POST /api/role with role",
    "/rule": "POST /api/rule with name, pump, who",
    "/agent": "POST /api/agent with name",
    "/copy": "POST /api/copy with folder, words",
    "/draft": ["North pump"],
    "/team": "POST /api/team with person",
    "/found":
      '"Send" stays switched off. GET /api/found/users was kept from the server, so what it brings is not there',
    "/late": "POST /api/late with name",
    "/colour": "POST /api/colour with colour, size",
  });
  // Nothing marks what a form needs but the button, which is off without it.
  const asked = (shape: string) => submits.find((one) => one.shape === shape)?.asks;
  expect(asked("/plan")).toEqual(["Name"]);
  expect(asked("/copy")).toEqual(["Folder", "Words"]);
  expect(asked("/colour")).toEqual([]);
}, 180_000);

it("chooses in a form what was chosen in the same form before, and leaves the rest as it stands", async () => {
  const sent = [
    {
      title: "Form colour",
      button: "Send",
      labels: ["Colour", "Size"],
      steps: [{ fill: "Colour", with: "Green" }, "Send"],
    },
  ];
  const { submits } = await formsServed(root, (url) =>
    gather(root, { url, source: [], style: [], sent }),
  );
  const colour = submits.find((one) => one.shape === "/colour");
  expect(colour?.steps).toEqual([{ fill: "Colour", with: "Green" }, "Send"]);
}, 180_000);

it("presses what stands in front, and fills in a field whatever it is made of", async () => {
  const flow: Flow = {
    goal: "Add a crate",
    start: "/open",
    steps: [
      "Add crate",
      { fill: "Name", with: "Rope" },
      { fill: "Kind", with: "Tin" },
      { fill: "Place", with: "Yard" },
      "Add crate",
    ],
    end: { reads: ["Rope of tin of Yard"] },
  };
  const walked = await formsServed(root, (url) =>
    entered(root, url, (enter, below) => walkAll(enter, below, { flows: [flow] })),
  );
  expect(walked.done.map((one) => one.why)).toEqual([undefined, undefined]);
  // It says why nothing came of a press, and not only that it took too long.
  const early = { ...flow, steps: ["Add crate", "Add crate"] };
  const { done } = await formsServed(root, (url) =>
    entered(root, url, (enter, below) => walkAll(enter, below, { flows: [early] })),
  );
  expect(done[0]?.why).toContain('"Add crate" is there and stays switched off');
}, 180_000);

/** Goes through pages of that application to which nothing leads. */
const seenOn = (...pages: string[]) =>
  formsServed(root, (url) =>
    gather(root, {
      url,
      source: [],
      style: [],
      first: Object.fromEntries(pages.map((one) => [one, one])),
    }),
  );

it("chooses every option of a choice, because the fields of a form can depend on it", async () => {
  const gathered = await seenOn("/item", "/log");
  const { forms, links } = summaryOf(gathered);
  const fieldsOf = (title: string) =>
    forms.find((one) => one.title === title)?.fields.map((one) => one.label);
  expect(fieldsOf("New item")).toEqual(["Name", "Kind", "Word", "Folder", "Number", "Month"]);
  // A list that is filtered with a choice has an address for it, and one of its options opens a form.
  expect(Object.keys(links)).toContain("/log?person");
  expect(Object.keys(links)).toContain("/log?range");
  expect(fieldsOf("Own time")).toEqual(["From"]);
  // The form behind the option is sent like every other one.
  expect(gathered.submits.map((one) => one.title)).toContain("Own time");
}, 180_000);

it("does not take an address for a page because the menu beside it is another one", async () => {
  const { pages } = await seenOn("/setup", "/quay");
  expect(pages).toContain("/setup");
  expect(pages).not.toContain("/quay");
}, 180_000);

it("presses each of two buttons with one name, and sees a form that has only ticks of its own", async () => {
  const { submits, places } = await seenOn("/twice");
  const sent = submits.map(({ title, effect }) => [title, effect?.sends]);
  expect(sent).toContainEqual(["Edit name", ["PATCH /api/name with name"]]);
  expect(sent).toContainEqual(["Edit pump", ["PATCH /api/pump with pump"]]);
  // The name says which of the two it is, so that somebody can press it again.
  const names = places.filter((one) => one.width === 1440).map((one) => one.name);
  expect(names).toContain('/twice, after "Edit" no. 2');
}, 180_000);

it("notices a form that says nothing when something is missing", async () => {
  const { submits } = await seenOn("/watch", "/plan");
  const watch = submits.find((one) => one.title === "New watch");
  expect(watch?.silent).toBe(true);
  expect(watch?.effect?.sends).toEqual(["POST /api/watch with name, pump"]);
  // One whose button is off says it by that.
  expect(submits.find((one) => one.title === "Form plan")?.silent).toBe(false);
}, 180_000);

it("finds the button of a form that works with a script of its own, and where a script leads", async () => {
  const gathered = await seenOn("/setup", "/sheet", "/help");
  const sheet = gathered.submits.find((one) => one.title === "Sheet");
  expect([sheet?.button, sheet?.effect?.sends]).toEqual(["Publish", ["PUT /api/sheet with head"]]);
  const setup = gathered.submits.find((one) => one.title === "Setup");
  expect([setup?.button, setup?.effect?.sends]).toEqual([
    "Save",
    ["PATCH /api/setup with address"],
  ]);
  const { links } = summaryOf(gathered);
  expect(Object.keys(links)).toContain("https://handbook.example.org/start");
  expect(Object.keys(links)).toContain("/api/help/file");
  // An address that sends on at once is where the button leads as well.
  expect(Object.keys(links)).toContain("/gate");
}, 180_000);
