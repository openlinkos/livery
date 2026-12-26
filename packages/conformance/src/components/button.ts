import { button } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { getPart, mount } from "../mount.ts";
import { opensMenu, pressChecks } from "../shared/press.ts";
import { defineSuite, recorder } from "../suite.ts";

const base = { children: "Save" };

export const buttonSuite = defineSuite(button, {
  base,
  reach: { open: opensMenu },
  checks: {
    ...pressChecks(button, base, "Save"),
    submit: {
      requires: "sends the form it stands in when it is meant to, and only then",
      async run(target) {
        for (const submit of [true, false]) {
          const sent = recorder();
          await mount(
            target,
            "Button",
            { ...base, submit },
            {
              around: (element) =>
                createElement(
                  "form",
                  {
                    onSubmit: (event) => {
                      event.preventDefault();
                      sent.call();
                    },
                  },
                  element,
                ),
            },
          );
          await userEvent.click(getPart(button, "root"));
          expect(sent.count, `forms sent with submit=${submit}`).toBe(submit ? 1 : 0);
        }
      },
    },
  },
});
