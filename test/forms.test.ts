import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Flow } from "../cli/src/flows.ts";
import { gather } from "../cli/src/gather.ts";
import { entered, walkAll } from "../cli/src/record.ts";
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
