import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Compared, compareFlows, compareWiring } from "../cli/src/compare.ts";
import { type Flow, otherWays } from "../cli/src/flows.ts";
import { type GatherWishes, gather, type Sent } from "../cli/src/gather.ts";
import { entered, walkAll } from "../cli/src/record.ts";
import { type Recorded, type Summary, summaryOf } from "../cli/src/summary.ts";
import { documentOf } from "./check/pages.ts";
import { served } from "./check/served.ts";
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
    "/places": "POST /api/places with name, note",
  });
  // Nothing marks what a form needs but the button, which is off without it.
  const asked = (shape: string) => submits.find((one) => one.shape === shape)?.asks;
  expect(asked("/plan")).toEqual(["Name"]);
  expect(asked("/copy")).toEqual(["Folder", "Words"]);
  expect(asked("/colour")).toEqual([]);
}, 180_000);

it("sends a form from another page of its kind when nothing leads to it on its own any more", async () => {
  const asked = new Set<string>();
  // What is open on the server decides which tab is there first, and only the other one can be narrowed by a time.
  const ended = `<label>Time range <select><option>7 days</option><option>Custom</option></select></label>
    <section></section>
    <script>
      document.querySelector("select").onchange = ({ target }) => {
        document.querySelector("section").innerHTML = target.value === "Custom"
          ? '<h2>Own time</h2><form><label>Start <input name="start"></label><button>Apply</button></form>' : "";
        document.querySelector("form")?.addEventListener("submit", (event) => {
          event.preventDefault();
          fetch("/api/own", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(event.target))) }).catch(() => {});
        });
      };
    </script>`;
  const { submits, notLooked } = await served(
    (path) => {
      if (path === "/")
        return documentOf({
          name: "start",
          body: '<a href="/sessions">Sessions</a> <a href="/sessions?state=ended">History</a>',
        });
      if (!path.startsWith("/sessions")) return undefined;
      const isFirst = !asked.has(path);
      asked.add(path);
      const body = isFirst || path.includes("ended") ? ended : "<p>What is open now</p>";
      return documentOf({ name: "sessions", body });
    },
    (url) => gather(root, { url, source: [], style: [] }),
  );
  expect(notLooked).toEqual([]);
  expect(submits.map((one) => [one.title, one.address, one.effect?.sends])).toEqual([
    ["Own time", "/sessions?state=ended", ["POST /api/own with start"]],
  ]);
}, 180_000);

it("chooses in a form what was chosen in the same form before, and leaves the rest as it stands", async () => {
  const sent = [
    {
      title: "Form colour",
      button: "Send",
      labels: ["Colour", "Size"],
      steps: [{ fill: "Colour", with: "Green" }, "Send"],
    },
    {
      title: "Form places",
      button: "Send",
      labels: ["Name", "Note", "Place"],
      steps: [{ fill: "Name", with: "Quay" }, { press: "South" }, "Send"],
    },
  ];
  const { submits } = await formsServed(root, (url) =>
    gather(root, { url, source: [], style: [], sent }),
  );
  const colour = submits.find((one) => one.shape === "/colour");
  expect(colour?.steps).toEqual([{ fill: "Colour", with: "Green" }, "Send"]);
  // What was chosen for one field with several boxes is a box of its own now.
  const places = submits.find((one) => one.shape === "/places" && one.width === 1440);
  expect(places?.effect?.sends).toEqual(["POST /api/places with name, note, south"]);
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

/** Goes through a flow in the interface before, and then on another page as in the one of now. */
const twice = (flow: Flow, page: string, steps = flow.steps) =>
  formsServed(root, async (url) => {
    const { done } = await entered(root, url, async (enter, below) => {
      const before = await walkAll(enter, below, { flows: [flow] });
      const known = before.map((one) => ({ ...one, sum: "", way: flow.steps }));
      const now = { flows: [{ ...flow, start: page, steps }] };
      return { known, now: await walkAll(enter, below, now, { before: known }) };
    });
    const result: Compared = {
      there: { wiring: 0, flows: 0, facts: 0 },
      items: [],
      differences: [],
    };
    compareFlows(
      { flows: done.known } as unknown as Recorded,
      done.now as Recorded["flows"],
      result,
    );
    return { ...result, known: done.known };
  });

it("takes the control that a step meant before, when several have its name now", async () => {
  const flow: Flow = {
    goal: "Set the pace",
    start: "/pace",
    steps: [
      { fill: "Valid for", with: "5" },
      { fill: "Remind after", with: "3" },
      { fill: "Unit", number: 2, with: "Days" },
      "Save",
    ],
    end: { reads: ["valid 5 Hours, remind 3 Days"] },
  };
  const { known, there, items } = await twice(flow, "/pace-new");
  expect(known.map((one) => one.why)).toEqual([undefined, undefined]);
  expect([there.flows, items]).toEqual([2, []]);
}, 180_000);

it("says that a flow was not compared when nothing tells which control is meant", async () => {
  const flow: Flow = {
    goal: "Set the pace",
    start: "/pace",
    steps: [{ fill: "Valid for", with: "5" }, "Save"],
    end: { reads: ["valid 5 Hours"] },
  };
  const { items } = await twice(flow, "/pace-more");
  expect(items.map((one) => one.state)).toEqual(["unseen", "unseen"]);
  expect(items[0]?.what).toBe('Whether "Set the pace" can be done at 1440');
  expect(items[0]?.why).toContain('Step 1: 4 fields are named "Valid for"');
  // Whoever knows it says it in the step.
  const steps = [{ fill: "Valid for", number: 4, with: "5" }, "Save"];
  expect((await twice(flow, "/pace-more", steps)).there.flows).toBe(2);
}, 180_000);

it("writes down which of several fields with one name was filled in", async () => {
  const { submits } = await seenOn("/pace");
  const steps = submits.find((one) => one.title === "Pace")?.steps;
  expect(steps).toEqual([
    { fill: "Valid for", with: "5" },
    { fill: "Unit", with: "Days", number: 1 },
    { fill: "Remind after", with: "3" },
    { fill: "Unit", with: "Days", number: 2 },
    "Save",
  ]);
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
  const gathered = await seenOn("/item", "/log?place=quay", "/log");
  const { forms, links } = summaryOf(gathered);
  const fieldsOf = (title: string) =>
    forms.find((one) => one.title === title)?.fields.map((one) => one.label);
  expect(fieldsOf("New item")).toEqual([
    "Name",
    "Kind",
    "Word",
    "Folder",
    "Kept for",
    // Two fields have the same label, and only this name tells one from the other.
    "Unit",
    // They come with the kind that is the last but one of 26.
    "Number",
    "Month",
  ]);
  // A list that is filtered with a choice has an address for it, and one of its options opens a form.
  expect(Object.keys(links)).toContain("/log?person");
  expect(Object.keys(links)).toContain("/log?range");
  // Two days that are filled in work at once.
  expect(Object.keys(links)).toContain("/log?since&until");
  expect(fieldsOf("Own time")).toEqual(["From"]);
  // The form behind the option is sent like every other one.
  expect(gathered.submits.map((one) => one.title)).toContain("Own time");
}, 180_000);

it("goes through the other choices of a form after a long list, and finds what they bring", async () => {
  /** The same form in one interface or the other. */
  const of = async (page: string) => {
    const gathered = await formsServed(root, (url) =>
      gather(root, { url, source: [], style: [], first: { [page]: "/sensor" } }),
    );
    return summaryOf(gathered);
  };
  const old = await of("/sensor");
  const fields = old.forms.find((one) => one.title === "New sensor")?.fields ?? [];
  const brought = ["Port", "Words to send", "Word to find"];
  expect(fields.map((one) => one.label)).toEqual(expect.arrayContaining(brought));
  const lostFields = (before: Summary, after: Summary) => {
    const result: Compared = {
      there: { wiring: 0, flows: 0, facts: 0 },
      items: [],
      differences: [],
    };
    compareWiring(before, after, result);
    return result.items.map((one) => one.what).filter((one) => one.startsWith("The field"));
  };
  for (const page of ["/sensor-open", "/sensor-covered", "/sensor-explained"]) {
    const now = await of(page);
    expect(lostFields(old, now), page).toEqual([]);
    expect(lostFields(now, old), page).toEqual([]);
  }
}, 180_000);

/** What is said of the fields of an interface when another one takes its place. */
const fieldsLost = (before: Summary, after: Summary) => {
  const result: Compared = {
    there: { wiring: 0, flows: 0, facts: 0 },
    items: [],
    differences: [],
  };
  compareWiring(before, after, result);
  return result.items.filter((one) => /[Tt]he field/.test(one.what));
};

describe("a form whose fields depend on what is chosen in it", () => {
  /** The page as one interface has it, looked at with what the interface before had when there was one. */
  const cardOf = async (page: string, before?: Summary) => {
    const forms = before?.forms.map(({ title, fields }) => ({
      title,
      shapes: ["/card"],
      labels: fields.map((one) => one.label),
    }));
    const wishes = { source: [], style: [], first: { [page]: "/card" }, ...(forms && { forms }) };
    const look = (url: string) => gather(root, { ...wishes, url });
    return summaryOf(await formsServed(root, look, { isAlone: true }));
  };
  const labelsOf = ({ forms }: Summary) =>
    forms.find((one) => one.title === "New card")?.fields.map((one) => one.label);
  const looks = ["/card", "/card-boxes", "/card-drawn", "/card-chosen", "/card-pressed"];

  it("has the same fields in the record, whatever the choice is made of", async () => {
    const own = ["Width", "Height", "Harbour", "Load", "Length", "Roof"];
    // The last one comes with an option of a choice that is there only with a gate.
    for (const page of looks)
      expect(labelsOf(await cardOf(page)), page).toEqual(
        expect.arrayContaining([...own, "Lock", "Digits"]),
      );
  }, 180_000);

  it("has lost none of them when another interface lets the same be chosen in another way", async () => {
    const old = await cardOf("/card-chosen");
    // Here a kind is a button. It was pressed like every other one, and then the button that has come with it.
    expect(labelsOf(old)).toContain("Guest");
    for (const page of looks) expect(fieldsLost(old, await cardOf(page, old)), page).toEqual([]);
  }, 180_000);

  it("is not compared where its options could not be chosen, and nothing in it is called lost", async () => {
    const list = await cardOf("/card");
    for (const [page, why] of [
      ["/card-covered", /^"Kind" is a choice in it, .* something lies over it/],
      ["/card-unnamed", /its radio buttons stand in no group with a name$/],
    ] as const) {
      const items = fieldsLost(list, await cardOf(page, list));
      expect(items.map((one) => one.what)).toContain('The field "Roof" of the form "New card"');
      expect([...new Set(items.map((one) => one.state))], page).toEqual(["unseen"]);
      expect(items[0]?.why).toMatch(why);
    }
  }, 180_000);
});

it("goes on after a choice of the language, and nothing that an option sends gets to the server", async () => {
  const wishes = { source: [], style: [], first: { "/voice": "/voice" } };
  const gathered = await formsServed(root, (url) => gather(root, { ...wishes, url }), {
    isAlone: true,
  });
  const fields = summaryOf(gathered).forms.find((one) => one.title === "Voice")?.fields;
  expect(fields?.map((one) => one.label)).toEqual(["Language", "Notices", "Address"]);
  expect(gathered.held.after).toEqual(["PATCH /api/voice"]);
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

it("presses the same on another record when a form of before is missing", async () => {
  const pages = ["/rules?of=r-10001a", "/rules?of=r-20002b"];
  const titlesOf = (forms?: GatherWishes["forms"]) =>
    formsServed(root, async (url) => {
      const first = Object.fromEntries(pages.map((one) => [one, one]));
      const { places } = await gather(root, {
        url,
        source: [],
        style: [],
        first,
        ...(forms && { forms }),
      });
      return places.filter((one) => one.width === 1440).flatMap((one) => one.census.forms);
    });
  const titles = async (...all: Parameters<typeof titlesOf>) => [
    ...new Set((await titlesOf(...all)).map((one) => one.title)),
  ];
  // One of a kind is enough, as long as nobody has said that there is more.
  expect((await titles()).filter((one) => one.startsWith("Edit"))).toHaveLength(1);
  const wanted = ["Edit pump", "Edit call"].map((title) => ({
    title,
    shapes: ["/rules"],
    labels: [],
  }));
  expect(await titles(wanted)).toEqual(expect.arrayContaining(["Edit pump", "Edit call"]));
}, 180_000);

/** What the interface before had, as far as a test says it. */
const comparedWith = (pages: string[], before: Pick<GatherWishes, "forms" | "sent">) =>
  formsServed(root, (url) =>
    gather(root, {
      url,
      source: [],
      style: [],
      first: Object.fromEntries(pages.map((one) => [one, one.split("?")[0] ?? one])),
      ...before,
    }),
  );

it("presses in a form what was pressed in another one of its kind, when a field is missing", async () => {
  const pages = ["/locker?of=k-10001a", "/locker?of=k-20002b"];
  const labels = ["Name", "Field", "Value"];
  const forms = ["Edit rope", "Edit lamp"].map((title) => ({ title, shapes: ["/locker"], labels }));
  const seen = summaryOf(await comparedWith(pages, { forms }));
  for (const { title } of forms) {
    const now = seen.forms.find((one) => one.title === title);
    expect(
      now?.fields.map((one) => one.label),
      title,
    ).toEqual(labels);
  }
}, 180_000);

it("chooses a filter first when the form of before is there only then, and goes that way", async () => {
  const flow: Flow = {
    goal: "Edit Lamp",
    start: "/crates?group=g2",
    steps: ["Actions of Lamp", "Edit", { fill: "Name", with: "Lamps" }, "Save"],
    only: "desktop",
    end: { sends: ["PATCH /api/crates"] },
  };
  const forms = [{ title: "Edit Lamp", shapes: ["/crates"], labels: ["Name"] }];
  const gathered = await comparedWith(["/crates"], { forms });
  const found = gathered.submits.find((one) => one.title === "Edit Lamp");
  expect([found?.shape, found?.effect?.sends]).toEqual([
    "/crates",
    ["PATCH /api/crates with name"],
  ]);
  // Nobody asked for the form of the other group.
  expect(gathered.submits.map((one) => one.title)).not.toContain("Edit Rope");
  const [way] = otherWays(gathered, flow, 1440);
  expect(way?.slice(0, 3)).toEqual([{ fill: "Group", with: "Lamp" }, "More", "Edit Lamp"]);
  const { done } = await formsServed(root, (url) =>
    entered(root, url, (enter, below) =>
      walkAll(enter, below, { flows: [{ ...flow, steps: way ?? [] }] }),
    ),
  );
  expect(done.map((one) => one.why)).toEqual([undefined]);
}, 180_000);

it("finds a form of before that is a part of another one now, with a button of its own", async () => {
  const before = [
    { title: "Depot", button: "Save", labels: ["Name"], steps: [] },
    { title: "Depot", button: "Allow", labels: ["Person", "Until"], steps: [] },
  ];
  const sentOf = async (sent: Sent[]) => {
    const { submits } = await comparedWith(["/depot"], { sent });
    const own = submits.filter((one) => one.shape === "/depot");
    return own.map((one) => [one.button, one.effect?.sends]);
  };
  expect(await sentOf([])).toEqual([["Save", ["PATCH /api/depot with name"]]]);
  expect(await sentOf(before)).toEqual([
    ["Allow", ["POST /api/allow with person, until"]],
    ["Save", ["PATCH /api/depot with name"]],
  ]);
  // The button alone says nothing. It can add a row to a form that has other fields.
  const other = [{ title: "Gates", button: "Add a gate", labels: ["Width", "Height"], steps: [] }];
  expect((await sentOf(other)).map(([button]) => button)).toEqual(["Save"]);
}, 180_000);

it("takes what is chosen in a row of a form for a field of it", async () => {
  const { forms } = summaryOf(await seenOn("/rules?of=r-10001a"));
  const labels = forms.find((one) => one.title === "Edit pump")?.fields.map((one) => one.label);
  expect(labels).toEqual(["Name", "What Anna may do", "What Ben may do"]);
}, 180_000);

it("notices a form that says nothing when something is missing", async () => {
  const { submits } = await seenOn("/watch", "/plan");
  const watch = submits.find((one) => one.title === "New watch");
  expect(watch?.silent).toBe(true);
  expect(watch?.effect?.sends).toEqual(["POST /api/watch with name, pump"]);
  // One whose button is off says it by that.
  expect(submits.find((one) => one.title === "Form plan")?.silent).toBe(false);
}, 180_000);

it("notices whether a form goes out while a field is empty", async () => {
  const { submits } = await seenOn("/loose", "/named", "/held");
  const emptyIn = (title: string) => submits.find((one) => one.title === title)?.empty;
  expect(emptyIn("New rope")).toEqual({ labels: ["Name", "Place"], isSent: true });
  // What the form names is asked for. Without the other one it goes out.
  expect(emptyIn("New hook")).toEqual({ labels: ["Place"], isSent: true });
  expect(submits.find((one) => one.title === "New hook")?.asks).toEqual(["Name"]);
  expect(emptyIn("New buoy")).toEqual({ labels: ["Name", "Place"], isSent: false });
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
