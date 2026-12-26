import "@openlinkos/livery/base.css";
import {
  Button,
  Checkbox,
  Combobox,
  DurationInput,
  Field,
  FileInput,
  Form,
  LiveryProvider,
  NumberInput,
  OneTimeCodeInput,
  RadioGroup,
  SearchInput,
  SecretInput,
  SegmentedControl,
  Select,
  Switch,
  Textarea,
  TextInput,
} from "@openlinkos/livery";
import { suites } from "@openlinkos/livery-conformance";
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { meddled, noticesFlaws, onceOpen, spoiled, unmoved, withProps } from "../flaws.tsx";

/** The form with something that happens after a person has sent it. */
const afterSending = (meddle: (form: HTMLFormElement) => void, when: "once" | "always" = "once") =>
  when === "once"
    ? meddled<HTMLFormElement>("Form", (form) => {
        form.addEventListener("submit", () => setTimeout(() => meddle(form)), { once: true });
      })
    : onceOpen<HTMLFormElement>("Form", (form) => {
        form.addEventListener("submit", () => setTimeout(() => meddle(form)));
      });

const notices = '[data-livery="form.problem"]';

noticesFlaws(suites.form, {
  outcome: unmoved("Form", "data-outcome"),
  submit: {
    "the button does nothing": {
      component: meddled("Form", (form) => {
        form.addEventListener("click", (event) => event.preventDefault());
      }),
      because: "after the button",
    },
    "Enter does nothing": {
      component: meddled("Form", (form) => {
        form.addEventListener("keydown", (event) => event.preventDefault());
      }),
      because: "after Enter",
    },
    "it gives nothing": {
      component: withProps("Form", ({ onSubmit }) => ({
        onSubmit: () => (onSubmit as (data: FormData) => void)(new FormData()),
      })),
      because: "api-gateway",
    },
  },
  mistakes: {
    "the browser stops it": {
      component: meddled<HTMLFormElement>("Form", (form) => {
        form.noValidate = false;
      }),
      because: "times sent",
    },
  },
  focus: {
    "the focus stays where it was": {
      component: meddled("Form", (form) => {
        form.addEventListener("focusin", (event) => (event.target as HTMLElement).blur());
      }),
      because: "focus after sending",
    },
  },
  "sent again": {
    "an old error takes the focus": {
      component: afterSending((form) => {
        const [first] = form.querySelectorAll<HTMLElement>("[aria-invalid=true]");
        first?.focus();
      }, "always"),
      because: "before the second answer",
    },
    "the same error again is no answer": {
      component: afterSending((form) => {
        if (form.querySelector("[aria-invalid=true]")) {
          form.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }, "always"),
      because: "the second answer",
    },
  },
  late: {
    "the focus stays when the answer is late": {
      component: afterSending((form) => form.dispatchEvent(new Event("input", { bubbles: true }))),
      because: "focus after the answer",
    },
    "it calls people back": {
      component: meddled("Form", (form) => {
        // What the form listens to never arrives.
        form.addEventListener("focusin", (event) => event.stopPropagation());
      }),
      because: "has gone on",
    },
  },
  summary: {
    "the names look like words": {
      component: spoiled("Form", (root) => {
        for (const button of root.querySelectorAll<HTMLElement>(
          "[data-livery='form.list'] button",
        )) {
          button.style.cssText = "text-decoration: none; background: none; border: 0";
        }
      }),
      because: "could be pressed",
    },
    "it never says how many": {
      component: spoiled("Form", (form) => {
        const title = form.querySelector(
          '[data-livery="form.problem"] [data-livery="callout.title"]',
        );
        if (title?.textContent) title.textContent = "";
      }),
      because: "to contain '2'",
    },
    "the names lead nowhere": {
      component: meddled("Form", (form) => {
        for (const name of form.querySelectorAll('[data-livery="form.list"] button')) {
          name.addEventListener("click", (event) => event.stopPropagation());
        }
      }),
      because: "after a press on the name",
    },
    "it stays for ever": {
      component: meddled("Form", (form) => {
        const notice = form.querySelector(notices)?.cloneNode(true);
        form.addEventListener("input", () => notice && form.append(notice), { once: true });
      }),
      because: "after",
    },
  },
  early: {
    "it says so before anybody has sent it": {
      component: meddled("Form", (form) => {
        const notice = document.createElement("div");
        notice.dataset.livery = "form.problem";
        form.append(notice);
      }),
      because: "length",
    },
  },
  announced: {
    "nothing is read out": {
      component: meddled("Form", (form) => {
        form.querySelector('[role="alert"]')?.removeAttribute("role");
      }),
      because: "what is read out",
    },
  },
});

const items = [
  { id: "a", label: "A" },
  { id: "b", label: "B" },
];
const wrong = { error: "This does not fit." };

test("reaches and sends every control that can stand in a field", async () => {
  const controls = {
    TextInput: <TextInput name="TextInput" defaultValue="a" />,
    Textarea: <Textarea name="Textarea" defaultValue="a" />,
    NumberInput: <NumberInput name="NumberInput" defaultValue={2} />,
    DurationInput: <DurationInput name="DurationInput" defaultValue={90} />,
    SearchInput: <SearchInput name="SearchInput" defaultValue="a" />,
    SecretInput: <SecretInput name="SecretInput" defaultValue="a" />,
    OneTimeCodeInput: <OneTimeCodeInput name="OneTimeCodeInput" defaultValue="123456" />,
    FileInput: <FileInput name="FileInput" defaultValue={[new File(["a"], "a.txt")]} />,
    Select: <Select name="Select" items={items} defaultValue="b" />,
    Combobox: <Combobox name="Combobox" items={items} defaultValue="b" />,
    Checkbox: <Checkbox name="Checkbox" label="A" defaultValue />,
    RadioGroup: <RadioGroup name="RadioGroup" items={items} defaultValue="b" />,
    Switch: <Switch name="Switch" defaultValue />,
    SegmentedControl: <SegmentedControl name="SegmentedControl" items={items} defaultValue="b" />,
  };
  const sent = vi.fn<(data: FormData) => void>();
  await render(
    <LiveryProvider>
      <Form onSubmit={sent} actions={<Button submit>Send</Button>}>
        {Object.entries(controls).map(([name, control]) => (
          <Field key={name} label={name} {...wrong}>
            {control}
          </Field>
        ))}
      </Form>
    </LiveryProvider>,
  );
  await page.getByRole("button", { name: "Send" }).click();
  const [data] = sent.mock.lastCall ?? [];
  expect([...(data?.keys() ?? [])].sort()).toEqual(Object.keys(controls).sort());

  for (const name of Object.keys(controls)) {
    const link = [...document.querySelectorAll<HTMLElement>('[data-livery="form.list"] button')];
    link.find(({ textContent }) => textContent === name)?.click();
    const field = document.activeElement?.closest('[data-livery="field"]');
    expect(field?.querySelector("label")?.textContent, "the field with the focus").toBe(name);
    expect(document.activeElement?.closest("[aria-hidden]"), name).toBeNull();
  }
});
