import type { Implementation } from "@openlinkos/livery-spec";
import { button, type FormProps, form, textInput } from "@openlinkos/livery-spec";
import { cloneElement, createElement, type ReactElement, useState } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { type Around, findParts, getPart, mount, settled } from "../mount.ts";
import { markedBy } from "../shared/moves.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

const inputs = () => findParts(textInput, "control") as HTMLInputElement[];
const summary = () => findParts(form, "problem")[0]?.textContent ?? "";

const send = async () => {
  (getPart(form, "root") as HTMLFormElement).requestSubmit();
  await settled();
};

function field(
  { Field, TextInput }: Implementation,
  name: string,
  error?: string,
  value = "",
): ReactElement {
  const children = createElement(TextInput, { name: name.toLowerCase(), defaultValue: value });
  return createElement(Field, { key: name, label: name, error, children });
}

/** The form with other fields in it than its base has. */
const holding =
  (fields: (components: Implementation) => readonly ReactElement[]): Around =>
  (element, components) =>
    cloneElement(element as ReactElement<FormProps>, { children: fields(components) });

const wrong = {
  around: holding((all) => [field(all, "Name", "Enter a name."), field(all, "Address")]),
  act: send,
};

/** A form that finds its mistakes when it is sent, as a project writes it. */
function Checked({
  element,
  components,
  answersAfter,
}: {
  readonly element: ReactElement<FormProps>;
  readonly components: Implementation;
  /** Milliseconds until the mistakes are known. */
  readonly answersAfter?: number;
}) {
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
  const { Field, TextInput } = components;
  const check = (data: FormData) => {
    const missing = ["name", "address"].filter((name) => data.get(name) === "");
    const found = Object.fromEntries(missing.map((name) => [name, "Fill this in."]));
    if (answersAfter === undefined) setErrors(found);
    else setTimeout(() => setErrors(found), answersAfter);
  };
  const part = (label: string, name: string) => {
    const corrected = () => setErrors(({ [name]: _, ...others }) => others);
    const children = createElement(TextInput, { name, onValueChange: corrected });
    return createElement(Field, { key: name, label, error: errors[name], children });
  };
  return cloneElement(element, {
    onSubmit: check,
    children: [part("Label", "label"), part("Name", "name"), part("Address", "address")],
  });
}

const checking =
  (answersAfter?: number): Around =>
  (element, components) =>
    createElement(Checked, {
      element: element as ReactElement<FormProps>,
      components,
      ...(answersAfter === undefined ? {} : { answersAfter }),
    });

export const formSuite = defineSuite(form, {
  base: (components) => ({
    children: field(components, "Name", undefined, "api-gateway"),
  }),
  samples: { error: "The server cannot be reached. Try again." },
  reach: { notice: wrong, problems: wrong },
  checks: {
    submit: {
      requires: "is sent by its button and by Enter, once, and gives what is in the fields",
      async run(target) {
        const { Button } = target.components;
        const sent = recorder<FormData>();
        const children = "Save";
        await mount(target, "Form", {
          onSubmit: sent.call,
          children: field(target.components, "Name", undefined, "api-gateway"),
          actions: createElement(Button, { submit: true, children }),
        });
        await userEvent.click(getPart(button, "root"));
        expect(sent.count, "times sent after the button").toBe(1);
        inputs()[0]?.focus();
        await userEvent.keyboard("{Enter}");
        expect(sent.count, "times sent after Enter").toBe(2);
        expect([...(sent.values[1] ?? [])]).toEqual([["name", "api-gateway"]]);
      },
    },
    outcome: {
      requires: "says for a moment on its button how it ended, when somebody has waited for it",
      async run(target) {
        const { Button } = target.components;
        for (const outcome of ["success", "failure"] as const) {
          let answer: (error?: string) => void = () => {};
          const Sent = () => {
            const [error, setError] = useState<string>();
            const onSubmit = () =>
              new Promise<void>((resolve) => {
                answer = (words) => {
                  setError(words);
                  resolve();
                };
              });
            const children = "Save";
            const props: FormProps = {
              onSubmit,
              ...(error === undefined ? {} : { error }),
              children: field(target.components, "Name", undefined, "api-gateway"),
              actions: createElement(Button, { submit: true, children }),
            };
            return createElement(target.components.Form, props);
          };
          await mount(target, "Form", { children: null }, { around: () => createElement(Sent) });
          const marked = await markedBy("data-outcome", "button", [], async () => {
            await userEvent.click(getPart(button, "root"));
            answer(outcome === "failure" ? "The server cannot be reached." : undefined);
            await new Promise((resolve) => setTimeout(resolve, 50));
          });
          expect(new Set(marked.map(({ sign }) => sign)), "data-outcome").toEqual(
            new Set([outcome]),
          );
        }
      },
    },
    mistakes: {
      requires: "is sent although a field is empty or wrong, so that the project can say what is",
      async run(target) {
        const sent = recorder<FormData>();
        const { Field, TextInput } = target.components;
        const children = createElement(TextInput, { type: "email", name: "email" });
        const field = { label: "E-mail", required: true, error: "Enter an address.", children };
        await mount(target, "Form", {
          children: createElement(Field, field),
          onSubmit: sent.call,
        });
        await send();
        expect(sent.count, "times sent").toBe(1);
      },
    },
    focus: {
      requires: "leads to the first field with an error after sending",
      async run(target) {
        await mount(target, "Form", {}, { around: checking() });
        await send();
        expect(document.activeElement, "focus after sending").toBe(inputs()[1]);
      },
    },
    late: {
      requires:
        "also leads there when the error comes later, unless the person has gone on in between",
      async run(target) {
        await mount(target, "Form", {}, { around: checking(100) });
        await send();
        await poll(() => document.activeElement, { message: "focus after the answer" }).toBe(
          inputs()[1],
        );
        await mount(target, "Form", {}, { around: checking(100) });
        await send();
        inputs()[0]?.focus();
        await poll(summary).toContain("2");
        expect(document.activeElement, "focus of a person who has gone on").toBe(inputs()[0]);
      },
    },
    "sent again": {
      requires:
        "waits for the answer when it is sent again, and leads to what is wrong now, not to what was wrong before",
      async run(target) {
        const { Button } = target.components;
        const all = target.components;
        let answer = () => {};
        /** The first answer is about one field, the second about another, or the same again. */
        const Asked = ({ says, how }: { says: readonly string[]; how: "promise" | "busy" }) => {
          const [times, setTimes] = useState(0);
          const [asking, setAsking] = useState(false);
          const ask = () => {
            setAsking(true);
            const answered = new Promise<void>((resolve) => {
              answer = () => {
                setTimes((before) => before + 1);
                setAsking(false);
                resolve();
              };
            });
            return how === "promise" ? answered : undefined;
          };
          const now = times === 0 ? undefined : says[times - 1];
          const children = ["Name", "Address"].map((name) =>
            field(all, name, now === name ? "Not accepted." : undefined),
          );
          const save = { submit: true, busy: how === "busy" && asking, children: "Save" };
          const actions = createElement(Button, save);
          return createElement(all.Form, { onSubmit: ask, actions, children });
        };
        for (const how of ["promise", "busy"] as const) {
          for (const [second, wanted] of [
            ["Address", 1],
            ["Name", 0],
          ] as const) {
            const around = () => createElement(Asked, { says: ["Name", second], how });
            await mount(target, "Form", {}, { around });
            const save = getPart(button, "root");
            const place = `${how}, then ${second}`;
            await userEvent.click(save);
            await settled();
            answer();
            await poll(() => document.activeElement, {
              message: `${place}: the first answer`,
            }).toBe(inputs()[0]);
            await userEvent.click(save);
            await settled();
            expect(document.activeElement, `${place}: before the second answer`).toBe(save);
            answer();
            await poll(() => document.activeElement, {
              message: `${place}: the second answer`,
            }).toBe(inputs()[wanted]);
          }
        }
      },
    },
    summary: {
      requires:
        "says after sending how many fields are wrong and which, and takes it back as they are corrected",
      async run(target) {
        await mount(target, "Form", {}, { around: checking() });
        await send();
        expect(summary()).toContain("2");
        const names = [...getPart(form, "list").querySelectorAll("button")];
        expect(names.map((name) => name.textContent)).toEqual(["Name", "Address"]);
        for (const name of names) {
          const style = getComputedStyle(name);
          const isSeen = (color: string) => !/[,/] 0\)$/.test(color);
          const looks =
            style.textDecorationLine.includes("underline") ||
            isSeen(style.backgroundColor) ||
            (Number.parseFloat(style.borderTopWidth) > 0 && isSeen(style.borderTopColor));
          expect(looks, "a name that looks as if it could be pressed").toBe(true);
        }
        await userEvent.keyboard("a");
        await settled();
        expect(summary(), "after the first is corrected").toContain("1");
        const [last] = getPart(form, "list").querySelectorAll("button");
        if (last) await userEvent.click(last);
        expect(document.activeElement, "focus after a press on the name").toBe(inputs()[2]);
        await userEvent.keyboard("a");
        await settled();
        expect(findParts(form, "problem"), "after all are corrected").toHaveLength(0);
      },
    },
    early: {
      requires: "does not sum up errors before it was sent",
      async run(target) {
        await mount(target, "Form", {}, { around: wrong.around });
        await settled();
        expect(findParts(form, "problem")).toHaveLength(0);
      },
    },
    announced: {
      requires: "has the notice read out when it appears",
      async run(target) {
        const { update } = await mount(target, "Form", { children: "Fields" });
        await update({ children: "Fields", error: "The server cannot be reached." });
        const notice = getPart(form, "problem").querySelector('[role="alert"]');
        expect(notice?.textContent, "what is read out").toContain("The server cannot be reached.");
      },
    },
  },
});
