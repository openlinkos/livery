import { type ComponentName, hyphenate } from "@openlinkos/livery-spec";
import { type Flaw, meddled, spoiled, withProps } from "../flaws.tsx";

type Flaws = Record<string, Flaw>;

/**
 * The flaws for `controlChecks`, which all controls of the group "Fields" share. `named` leads from
 * the element of the `ref` to the one that a screen reader names, where that is another one.
 */
export function controlFlaws(
  name: ComponentName,
  named: (element: HTMLElement) => Element | null = (element) => element,
) {
  return {
    label: {
      "it has another name": {
        component: withProps(name, ({ label }) => ({ label: label && "Other" })),
        because: "alone",
      },
      "it does not say what the field says": {
        component: spoiled(name, (element) => named(element)?.removeAttribute("aria-describedby")),
        because: "accessible description",
      },
    } as Flaws,
    form: {
      "it has no name in the form": {
        component: withProps(name, () => ({ name: undefined })),
        because: "sent",
      },
      "it is sent when disabled": {
        component: withProps(name, () => ({ disabled: false })),
        because: "when disabled",
      },
    } as Flaws,
  };
}

/** The flaws for `textChecks`. */
export function textFlaws(name: ComponentName, { canBeReadOnly = true } = {}) {
  const whenReadOnly: Flaws = {
    "it can be changed when read-only": {
      component: withProps(name, () => ({ readOnly: false })),
      because: "after typing into it",
    },
    "the keyboard cannot reach it when read-only": {
      component: meddled(name, (control, { readOnly }) => {
        if (readOnly) control.tabIndex = -1;
      }),
      because: "focus when read-only",
    },
  };
  return {
    typing: {
      "it gives the value too late": {
        component: withProps(name, ({ onValueChange }) => ({
          onValueChange: (value: string) => {
            if (value !== "ab") (onValueChange as (value: string) => void)(value);
          },
        })),
        because: "what it gives",
      },
      "it swallows what is typed": {
        component: withProps(name, () => ({ value: "a" })),
        because: "what it shows",
      },
    } as Flaws,
    controlled: {
      "it only starts with the value": {
        component: withProps(name, ({ value }) => ({ value: undefined, defaultValue: value })),
        because: "after typing",
      },
    } as Flaws,
    unavailable: {
      "it can be focused when disabled": {
        component: withProps(name, () => ({ disabled: false })),
        because: "disabled",
      },
      ...(canBeReadOnly && whenReadOnly),
    } as Flaws,
  };
}

/** The flaws for `choiceChecks`. */
export function choiceFlaws(name: ComponentName) {
  type Items = readonly Readonly<Record<string, unknown>>[];
  return {
    picking: {
      "the arrow keys do not pick": {
        component: spoiled(name, (radio) => {
          radio.parentElement
            ?.closest('[role="radiogroup"]')
            ?.addEventListener("keydown", (event) => event.stopPropagation(), { capture: true });
        }),
        because: "after an arrow key",
      },
      "every option is a stop for Tab": {
        component: spoiled(name, (radio) => {
          for (const one of radio
            .closest('[role="radiogroup"]')
            ?.querySelectorAll('[role="radio"]') ?? []) {
            (one as HTMLElement).tabIndex = 0;
          }
        }),
        because: "focus after Tab",
      },
      "the label of the field picks the first": {
        component: meddled(name, (radio) => {
          const label = radio.closest('[data-livery="field"]')?.querySelector("label");
          label?.addEventListener("click", () => radio.click());
        }),
        because: "after a press on the label of the field",
      },
    } as Flaws,
    controlled: {
      "it only starts with the value": {
        component: withProps(name, ({ value }) => ({ value: undefined, defaultValue: value })),
        because: "after picking",
      },
    } as Flaws,
    "disabled-option": {
      "it can be picked": {
        component: withProps(name, ({ items }) => ({
          items: (items as Items).map((item) => ({ ...item, disabled: false })),
        })),
        because: "aria-disabled",
      },
    } as Flaws,
    unavailable: {
      "it can be changed when read-only": {
        component: withProps(name, () => ({ readOnly: false })),
        because: "when read-only",
      },
      "it can be focused when disabled": {
        component: withProps(name, () => ({ disabled: false })),
        because: "focus when disabled",
      },
    } as Flaws,
  };
}

/** The flaws for `lengthCheck`. */
export function lengthFlaws(name: ComponentName) {
  const styled = (property: string, value: string) =>
    meddled(name, (element) => {
      const root = element.closest<HTMLElement>(`[data-livery="${hyphenate(name)}"]`);
      root?.style.setProperty(property, value);
    });
  return {
    "it is as wide as the form": {
      component: styled("inline-size", "100%"),
      because: "in a wide form",
    },
    "it is wider than its place": {
      component: styled("min-inline-size", "200px"),
      because: "in a narrow place",
    },
  } as const satisfies Record<string, Flaw>;
}
