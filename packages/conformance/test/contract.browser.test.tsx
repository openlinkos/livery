// A check that cannot fail proves nothing. Here every general check passes a correct component and
// then notices each of the flaws listed for it.
import "./fixtures/sample.css";
import {
  type ConformanceTarget,
  checkLimit,
  contractChecks,
  defineSuite,
  getPart,
  inTurn,
} from "@openlinkos/livery-conformance";
import {
  type Attributes,
  type PropsOf,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec";
import { type CSSProperties, type ReactNode, useState } from "react";
import { createPortal } from "react-dom";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { type MotionFlaw, movingWith, settle } from "./fixtures/moving.tsx";
import { sample } from "./fixtures/sample.ts";

type SampleProps = PropsOf<typeof sample>;

/** What each check has to notice, with a piece of the failure that shows it was for this reason. */
const flaws = {
  parts: {
    "a part is missing": 'part "note"',
    "a part is there without a reason": 'part "note"',
    "a part is in the wrong place": 'part "note" inside "root"',
    "a part that stands beside the root is inside it": 'part "hint" inside "root"',
    "a family is not shown": 'family of "root"',
    "an entry is not drawn": 'part "entry"',
  },
  choices: {
    "a choice is always the same": "intent",
    "a default is not shown": "intent",
    "a choice of an entry is not shown": "status of entry 1",
    "a part has a word that it does not know": 'tone of "hint"',
    "a choice of a part never shows": 'tone of "hint"',
  },
  states: {
    "a state never shows": 'state "root.busy"',
    "a state always shows": 'state "root.busy"',
    "a state shows on one of its parts only": 'state "action.busy"',
    "a state of a part never shows": 'state "open"',
    "what is heard says something else": 'aria-busy="false"',
  },
  closed: {
    "className arrives": "className",
    "style arrives": "style",
    "data-testid arrives": "data-testid",
    "onClick arrives": "onClick",
  },
  ref: {
    "the ref is another element": "ref",
    "there is no ref": "ref",
    "the ref cannot do what it says": "functions that the element does not have",
  },
  "no-injected-styles": {
    "a style element is rendered": "style sheets",
  },
  accessibility: {
    "a picture has no name": "image-alt",
    "what is hidden takes the focus": "aria-hidden-focus",
    "the button has no name": "button-name",
    "a number is read as part of the word": "“Example” and “12” have 6 pixels between them",
  },
  contrast: {
    "weak text": "“Example” has",
    "weak text in dark only": "dark",
    "weak text under the pointer only": 'pointer on "action"',
    "weak text through opacity": "“Example” has",
  },
  focus: {
    "no focus ring": 'pixels changed by the focus on "action"',
    "a focus ring that nobody sees": 'pixels changed by the focus on "action"',
    "the keyboard does not get there": "does not take the focus",
    "a focus told by a ground": 'forced colours, pixels changed by the focus on "action"',
  },
  visible: {
    "a part is not drawn": '"note": it is not shown',
    "a part cannot be seen through": '"note": it is not shown',
    "a part is clipped away": '"note": nothing of it is left',
    "a part is outside the page": '"note": nothing of it is left',
    "the text of a part is cut away": "of “Example”",
    "a line of a part is cut in half": "pixels are left in height",
    "a control in a part is cut off": "controls that nobody sees",
    "a little of a control is left": "controls that nobody sees",
    "a control that comes with a handler is cut off": "with onRemove, controls that nobody sees",
    "a part is gone in a narrow window": "in a narrow window",
    "a part is gone in forced colours": 'gone in forced colours\n- "dot"',
    "a part that may hide is never seen": "parts that nobody ever sees",
  },
  "text-size": {
    "text for nobody's eyes": "“Example” has 8.0px",
    "text that is drawn smaller": "“Example” has 7.0px",
  },
  look: {
    "two words look alike": 'light: intent "neutral" and "danger"',
    "a state looks like none": 'light: "root" with and without "busy"',
    "a state is told by a ground": 'forced colours: "root" with and without "busy"',
    "what is picked is hardly seen": 'light: "entry" with and without "selected"',
    "the part that tells a state always does": '"note" is the same with and without "stale"',
  },
  edge: {
    "an edge that nobody sees": 'the contrast of the edge of "action"',
    "no edge": 'the contrast of the edge of "action"',
    "a surface that runs into the page": 'light, how far "hint" can be told from what is under it',
  },
  highlight: {
    "the highlight cannot be seen": 'a highlighted "entry"',
    "the highlight is lost on what is picked": 'a highlighted "entry" that is picked',
  },
  target: {
    "a small target": 'misses around "action"',
    "something covers the target": 'misses around "action"',
  },
  mirror: {
    "a part stays on the left": '"action" is',
    "a part has room on one side of the window": '"note" is 40 pixels off',
    "a number loses its room": "“Example” and “12” have 4 pixels between them, not 10",
  },
  width: {
    "as narrow as its words": "in Stack: ",
    "wide in a block only": "in Page: ",
  },
  reflow: {
    "text does not wrap": "sample.note",
    "a fixed width": "sample.note",
  },
  moments: {
    "what comes is not marked": "comes unseen",
    "what comes has no turn": "has no turn",
    "a mark is never taken away": "still coming when nothing moves",
    "what goes is gone at once": '"note" is gone at once',
    "what goes stays for ever": "still there",
  },
  movement: {
    "it comes late": '"sample.note": 3000 ms',
    "it moves for ever": '"sample.dot": for ever',
    "it moves for a long time": '"sample.dot": 9000 ms',
    "it cannot be used on its way": "controls that cannot be used on their way",
    "it leaves slowly": "leaves for more than 700 ms",
  },
  less: {
    "it moves all the same": '"sample.note": translate',
  },
  settles: {
    "nothing is brought to its end": "still moves",
    "something is still marked": "still marked",
  },
} as const;

type Flaw = { [Check in keyof typeof flaws]: keyof (typeof flaws)[Check] }[keyof typeof flaws];

const styles: Partial<Record<Flaw, CSSProperties>> = {
  "weak text": { color: "#bbb" },
  "weak text through opacity": { opacity: 0.4 },
  "no focus ring": { outline: "none" },
  "a focus ring that nobody sees": { outlineColor: "rgb(128 128 128 / 0.1)" },
  "the highlight cannot be seen": { outline: "none" },
  "the highlight is lost on what is picked": {},
  "a part stays on the left": { position: "fixed", left: 16 },
  "an edge that nobody sees": { borderColor: "rgb(128 128 128 / 0.2)" },
  "no edge": { border: "none" },
  "a small target": { minHeight: 16, height: 16, padding: 0, lineHeight: 1 },
};

/** Flaws in the look of the note. */
const notes: Partial<Record<Flaw, CSSProperties>> = {
  "a part is not drawn": { display: "none" },
  "a part cannot be seen through": { opacity: 0 },
  "a part is clipped away": { clipPath: "inset(50%)" },
  "a part is outside the page": { position: "absolute", insetInlineStart: -5000 },
  "the text of a part is cut away": { width: 12, overflow: "hidden", whiteSpace: "nowrap" },
  "a part has room on one side of the window": { marginLeft: 40 },
  "a line of a part is cut in half": { height: 8, overflow: "hidden" },
  "text for nobody's eyes": { fontSize: 8 },
  "text that is drawn smaller": { scale: "0.5" },
};

/** Flaws in how it moves. */
const movements: Partial<Record<Flaw, MotionFlaw>> = {
  "what comes is not marked": { unmarked: true },
  "what comes has no turn": { withoutTurn: true },
  "a mark is never taken away": { markStays: true },
  "what goes is gone at once": { goneAtOnce: true },
  "what goes stays for ever": { neverLeaves: true },
  "it comes late": { css: "[data-entering] { transition: opacity 1s 2s }" },
  "it moves for ever": {
    css: '@keyframes run { to { rotate: 1turn } } [data-livery="sample.dot"] { animation: run 1s infinite }',
  },
  "it moves for a long time": {
    css: '@keyframes run { to { rotate: 1turn } } [data-livery="sample.dot"] { animation: run 3s 3 }',
  },
  "it cannot be used on its way": {
    css: '@keyframes wait { from { visibility: hidden } to { visibility: hidden } } [data-livery="sample.action"] { animation: wait 1s }',
  },
  "it leaves slowly": { css: "[data-ending-style] { transition: opacity 1s }" },
  "it moves all the same": {
    css: "[data-entering] { transition: translate 80ms !important } [data-starting-style] { translate: 0 4px !important }",
  },
  "nothing is brought to its end": {},
  "something is still marked": { markStays: true },
};

/** Flaws in how wide the whole is. */
const roots: Partial<Record<Flaw, CSSProperties>> = {
  "as narrow as its words": { width: "fit-content" },
  "wide in a block only": { alignSelf: "start" },
};

/** Flaws that need a style sheet, by the class that has them. */
const classes: Partial<Record<Flaw, string>> = {
  "two words look alike": "alike",
  "a state looks like none": "unsaid",
  "a state is told by a ground": "grounded",
};

/** Gives the element that can do a thing more. */
const able = (ref: SampleProps["ref"]) => (element: HTMLButtonElement | null) => {
  const given = element && Object.assign(element, { shake: () => {} });
  if (typeof ref === "function") ref(given);
  else if (ref) ref.current = given;
};

function sampleWith(flaw?: Flaw) {
  // biome-ignore lint/correctness/noComponentHookFactories: called at module level only
  return function Sample(props: SampleProps) {
    const { children, intent, note: given, busy, items = [], ref } = withDefaults(sample, props);
    const [open, setOpen] = useState(false);
    const [pointed, setPointed] = useState(false);
    const note = flaw === "the part that tells a state always does" ? "Example" : given;
    const passed = props as unknown as Record<string, never>;

    const root: Attributes = {
      ...rootAttributes(sample, {
        intent: flaw === "a choice is always the same" ? "neutral" : intent,
        busy: flaw !== "a state never shows" && (busy || flaw === "a state always shows"),
        stale: Boolean(given),
      }),
      ...(flaw === "a default is not shown" && !props.intent && { "data-intent": undefined }),
      ...(flaw === "a family is not shown" && { "data-family": undefined }),
      ...(flaw === "data-testid arrives" && { "data-testid": passed["data-testid"] }),
    };
    const inDark = document.documentElement.dataset.mode === "dark";
    const waits = busy && flaw !== "a state shows on one of its parts only";
    const weak =
      (flaw === "weak text in dark only" && inDark) ||
      (flaw === "weak text under the pointer only" && pointed);
    const tone = flaw === "a part has a word that it does not know" ? "shy" : "loud";
    const hint = (
      <div
        {...partAttributes(sample, "hint")}
        data-tone={flaw === "a choice of a part never shows" ? undefined : tone}
        style={{
          ...(flaw === "a part that may hide is never seen" && { display: "none" }),
          ...(flaw === "a surface that runs into the page" && { border: "none" }),
        }}
      >
        Pressed
      </div>
    );
    const line = (
      <p
        {...partAttributes(sample, "note")}
        className={flaw === "a part is gone in a narrow window" ? "wide-only" : undefined}
        style={flaw && notes[flaw]}
      >
        {note}
        {flaw === "a number loses its room" && " "}
        {(flaw === "a number loses its room" ||
          flaw === "a number is read as part of the word") && (
          <span style={{ marginInlineStart: 6 }}>12</span>
        )}
      </p>
    );
    const showNote = note
      ? flaw !== "a part is missing"
      : flaw === "a part is there without a reason";
    const wide: CSSProperties = {
      ...(flaw === "text does not wrap" && { whiteSpace: "nowrap", width: "max-content" }),
      ...(flaw === "a fixed width" && { width: 500 }),
    };

    return (
      // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: a flaw
      <div
        {...root}
        className={flaw === "className arrives" ? passed.className : flaw && classes[flaw]}
        style={flaw === "style arrives" ? passed.style : flaw && roots[flaw]}
        onClick={flaw === "onClick arrives" ? passed.onClick : undefined}
        ref={flaw === "the ref is another element" ? (ref as never) : undefined}
      >
        {flaw === "a style element is rendered" && <style>{"p { margin: 0 }"}</style>}
        {flaw === "a picture has no name" && (
          // biome-ignore lint/a11y/useAltText: a flaw
          <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
        )}
        {/* What libraries add: it passes the focus on, or is there for a form. */}
        <span
          data-base-ui-focus-guard={flaw === "what is hidden takes the focus" ? undefined : ""}
          aria-hidden="true"
          tabIndex={open || flaw === "what is hidden takes the focus" ? 0 : -1}
        />
        <span className="sample-hidden">For forms</span>
        {(flaw === "a control in a part is cut off" ||
          flaw === "a little of a control is left") && (
          <span
            style={{
              display: "block",
              width: flaw === "a little of a control is left" ? 6 : 0,
              overflow: "hidden",
            }}
          >
            <button type="button" aria-label="Remove" style={{ width: 24, height: 24 }} />
          </span>
        )}
        {props.onRemove && (
          <span
            style={{
              display: "block",
              width: flaw === "a control that comes with a handler is cut off" ? 6 : undefined,
              overflow: "hidden",
            }}
          >
            <button
              type="button"
              aria-label="Remove"
              style={{ width: 24, height: 24 }}
              onClick={() => props.onRemove?.()}
            />
          </span>
        )}
        <span
          {...partAttributes(sample, "dot")}
          className={flaw === "a part is gone in forced colours" ? "ground-only" : undefined}
        />
        <div style={{ position: "relative", width: "fit-content", maxWidth: "100%" }}>
          <button
            type="button"
            {...partAttributes(sample, "action", {
              open: open && flaw !== "a state of a part never shows",
              busy: waits,
            })}
            ref={
              flaw === "the ref is another element" || flaw === "there is no ref"
                ? undefined
                : flaw === "the ref cannot do what it says"
                  ? ref
                  : able(ref)
            }
            style={{
              ...(flaw && styles[flaw]),
              ...(weak && { color: "#777", background: "#888" }),
            }}
            className={flaw === "a focus told by a ground" ? "filled" : undefined}
            aria-busy={flaw === "what is heard says something else" ? false : waits || undefined}
            disabled={undefined}
            tabIndex={flaw === "the keyboard does not get there" ? undefined : 0}
            onFocus={(event) => {
              if (flaw === "the keyboard does not get there") event.currentTarget.blur();
            }}
            onPointerEnter={() => setPointed(true)}
            onPointerLeave={() => setPointed(false)}
            onClick={() => setOpen(true)}
          >
            {flaw === "the button has no name" ? null : children}
          </button>
          {flaw === "something covers the target" && (
            <span style={{ position: "absolute", inset: "0 0 50% 0" }} />
          )}
        </div>
        <div style={wide}>
          {showNote &&
            (flaw === "a part is in the wrong place" ? createPortal(line, document.body) : line)}
        </div>
        {flaw !== "an entry is not drawn" &&
          items.slice(0, 2).map(({ label, status = "neutral", selected }, index) => (
            <div
              key={label}
              {...partAttributes(sample, "entry", {
                status: flaw === "a choice of an entry is not shown" ? undefined : status,
                selected,
                highlighted: open && index === 0,
              })}
              className={
                flaw === "the highlight is lost on what is picked"
                  ? "lost"
                  : flaw === "what is picked is hardly seen"
                    ? "faint"
                    : undefined
              }
              style={flaw === "the highlight cannot be seen" ? styles[flaw] : undefined}
            >
              {label}
            </div>
          ))}
        {open &&
          (flaw === "a part that stands beside the root is inside it"
            ? hint
            : createPortal(hint, document.body))}
      </div>
    );
  };
}

const press = () => userEvent.click(getPart(sample, "action"));

const items = [{ label: "One", status: "danger" }, { label: "Two" }, { label: "Three" }] as const;

const checks = contractChecks(
  defineSuite(sample, {
    base: { children: "Example" },
    // The third is not drawn, as in a list that shows only the first ones.
    samples: { items },
    reach: {
      hint: { act: press },
      open: { act: press },
      selected: { props: { items: [{ label: "One", selected: true }] } },
      highlighted: { props: { items }, act: press },
    },
    movements: { enter: ["note", "hint"], follow: ["entry"], exit: ["note"] },
    checks: {},
  }),
);

const Column = ({ children }: { children?: ReactNode }) => (
  <div style={{ display: "flex", flexDirection: "column" }}>{children}</div>
);

const target = (flaw?: Flaw): ConformanceTarget => ({
  name: "sample",
  components: { Sample: sampleWith(flaw), Stack: Column, Page: Column, Card: Column } as never,
  functions: {
    settle: flaw === "nothing is brought to its end" ? async () => {} : settle,
  } as never,
  wrapper: movingWith(flaw && movements[flaw]),
});

test("every general check has flaws to notice", () => {
  expect(Object.keys(flaws).map((key) => `Sample/${key}`)).toEqual(checks.map(({ id }) => id));
});

for (const check of checks) {
  const cases = flaws[check.id.replace("Sample/", "") as keyof typeof flaws];
  test(
    `${check.id} passes a correct component`,
    () => inTurn(() => check.run(target())),
    checkLimit,
  );
  test.each(Object.entries(cases))(
    `${check.id} notices: %s`,
    async (flaw, because) => {
      await expect(inTurn(() => check.run(target(flaw as Flaw)))).rejects.toThrow(because);
    },
    checkLimit,
  );
}

test("a definition whose part nothing brings about is noticed", async () => {
  const [parts] = contractChecks(
    defineSuite(sample, {
      base: { children: "Example" },
      samples: { items: [{ label: "One" }] },
      checks: {},
    }),
  );
  await expect(parts?.run(target())).rejects.toThrow("no props and no scenario");
});

/** A dot that comes back slowly when it was taken away, and after it a part that draws nothing. */
const spaced = {
  ...sample,
  props: {},
  parts: {
    root: sample.parts.root,
    dot: sample.parts.dot,
    gap: { description: "Room after the dot." },
  },
  states: {},
  ref: { part: "root", element: "HTMLDivElement" },
} as const;

const Spaced = () => (
  <div {...rootAttributes(spaced, {})}>
    <span {...partAttributes(spaced, "dot")} className="slow" />
    <span {...partAttributes(spaced, "gap")} />
  </div>
);

test("a part that draws nothing is not taken for one that comes back slowly", async () => {
  const suite = contractChecks(defineSuite(spaced, { base: {}, checks: {} }));
  const visible = suite.find(({ id }) => id === "Sample/visible");
  expect(visible).toBeDefined();
  await visible?.run({ ...target(), components: { Sample: Spaced } as never });
});

const Restless = () => (
  <div {...rootAttributes(spaced, {})}>
    <span {...partAttributes(spaced, "dot")} />
    <span {...partAttributes(spaced, "gap")} />
    <span className="far" />
  </div>
);

test("a part that draws nothing is not taken for something else that is drawn anew", async () => {
  const suite = contractChecks(defineSuite(spaced, { base: {}, checks: {} }));
  const visible = suite.find(({ id }) => id === "Sample/visible");
  expect(visible).toBeDefined();
  await visible?.run({ ...target(), components: { Sample: Restless } as never });
});

/** A dot that turns while it is at work. Nothing else says that it is. */
const turning = {
  ...spaced,
  props: { busy: sample.props.busy },
  parts: { root: sample.parts.root, dot: { description: "It turns.", when: { busy: true } } },
  states: { busy: { description: "It is at work.", when: { busy: true } } },
} as const;

const Turning = ({ busy = false, dot = "turning" }) => (
  <div {...rootAttributes(turning, { busy })} className="unsaid">
    {busy && <span {...partAttributes(turning, "dot")} className={dot} />}
  </div>
);
const TurningUnseen = ({ busy = false }) => <Turning busy={busy} dot="turning unseen" />;

test("a state is seen by the part that comes with it, and not because that has turned", async () => {
  const suite = contractChecks(defineSuite(turning, { base: {}, checks: {} }));
  const look = suite.find(({ id }) => id === "Sample/look");
  await look?.run({ ...target(), components: { Sample: Turning } as never });
  await expect(
    look?.run({ ...target(), components: { Sample: TurningUnseen } as never }),
  ).rejects.toThrow('"root" with and without "busy", 0 pixels differ');
});

test("something with a width of its own that is stretched is noticed", async () => {
  const own = defineSuite({ ...sample, ownWidth: true }, { base: { children: "Go" }, checks: {} });
  const width = contractChecks(own).find(({ id }) => id === "Sample/width");
  await expect(width?.run(target())).rejects.toThrow("in div: ");
  await width?.run(target("as narrow as its words"));
});

test("a sentence that nothing contradicts is noticed", async () => {
  const always = {
    ...sample,
    parts: { ...sample.parts, note: { description: "", when: "seldom" } },
  };
  const states = { ...sample.states, busy: { description: "", when: "seldom", on: "root" } };
  const suite = (definition: object) =>
    contractChecks(
      defineSuite(
        { ...sample, ...definition },
        {
          base: { children: "Example", note: "Example", busy: true },
          samples: { items },
          reach: {
            selected: { props: { items: [{ label: "One", selected: true }] } },
            hint: { act: press },
            open: { act: press },
            highlighted: { props: { items }, act: press },
          },
          checks: {},
        },
      ),
    );
  await expect(suite(always)[0]?.run(target())).rejects.toThrow(
    '"note", said to be there when seldom',
  );
  await expect(suite({ states })[2]?.run(target())).rejects.toThrow(
    '"busy", said to hold when seldom',
  );
});
