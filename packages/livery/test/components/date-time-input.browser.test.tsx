import "@openlinkos/livery/base.css";
import { DateTimeInput } from "@openlinkos/livery";
import { suites } from "@openlinkos/livery-conformance";
import type { DateTimeInputProps } from "@openlinkos/livery-spec";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";
import { lengthFlaws } from "../shared/controls.tsx";
import { emptiedFlaws } from "../shared/emptied.tsx";

const name = "DateTimeInput";

/** Does something to the whole frame. The ref leads only to the first piece in it. */
const inFrame = (meddle: (frame: HTMLElement) => void) =>
  meddled(name, (segment) => {
    const frame = segment.closest<HTMLElement>('[data-livery="date-time-input"]');
    if (frame) meddle(frame);
  });

/** Takes the keys away that are pressed together with Alt. */
function WithoutAlt(props: DateTimeInputProps) {
  return (
    <div onKeyDownCapture={(event) => event.altKey && event.stopPropagation()}>
      <DateTimeInput {...props} />
    </div>
  );
}

const stop = (event: Event) => event.stopImmediatePropagation();

noticesFlaws(suites.dateTimeInput, {
  length: lengthFlaws("DateTimeInput"),
  semantics: {
    "it does not say the time zone": {
      component: inFrame((root) => {
        root.querySelector('[data-livery="date-time-input.zone"]')?.replaceChildren();
      }),
      because: "description",
    },
    "it always asks for a time": {
      component: withProps(name, () => ({ type: "moment" })),
      because: "names of the pieces",
    },
  },
  field: {
    "it does not say that it is wrong": {
      component: inFrame((root) => {
        for (const piece of root.querySelectorAll("[aria-invalid]")) {
          piece.removeAttribute("aria-invalid");
        }
      }),
      because: "aria-invalid",
    },
    "its label leads nowhere": {
      component: inFrame((root) => {
        for (const input of root.querySelectorAll("input")) input.removeAttribute("id");
      }),
      because: "focus after a press on the label",
    },
  },
  typing: {
    "it keeps the month and the day": {
      component: withProps(name, ({ onValueChange }) => ({
        onValueChange: (value: string | null) =>
          (onValueChange as (value: string | null) => void)(value && `${value.slice(0, 4)}-01-01`),
      })),
      because: "what it gives",
    },
    "it says nothing when a piece is deleted": {
      component: withProps(name, ({ onValueChange }) => ({
        onValueChange: (value: string | null) =>
          value && (onValueChange as (value: string | null) => void)(value),
      })),
      because: "after a piece was deleted",
    },
  },
  emptied: emptiedFlaws("DateTimeInput"),
  moment: {
    "it gives the time on the clock as if it were UTC": {
      component: withProps(name, ({ onValueChange }) => ({
        onValueChange: (value: string | null) => {
          const local = value ? new Date(Date.parse(value) + 3_600_000).toISOString() : null;
          (onValueChange as (value: string | null) => void)(local);
        },
      })),
      because: "what it gives",
    },
  },
  calendar: {
    "it does not open from the keyboard": {
      component: WithoutAlt,
      because: "open after Alt and Down",
    },
  },
  time: {
    "it forgets the time": {
      component: withProps(name, ({ onValueChange }) => ({
        onValueChange: (value: string | null) =>
          (onValueChange as (value: string | null) => void)(
            value && `${value.slice(0, 10)}T00:00:00Z`,
          ),
      })),
      because: "what it gives",
    },
  },
  limits: {
    "it has none": {
      component: withProps(name, () => ({ min: undefined, max: undefined })),
      because: "day 4",
    },
  },
  actions: {
    "it only knows the day it had": {
      component: withProps(name, ({ onValueChange, defaultValue }) => ({
        onValueChange: () => (onValueChange as (value: unknown) => void)(defaultValue),
      })),
      because: "today",
    },
    "it can always be cleared": {
      component: withProps(name, () => ({ clearable: true })),
      because: "Clear without `clearable`",
    },
  },
  controlled: {
    "it takes what is typed": {
      component: withProps(name, ({ value }) => ({ value: undefined, defaultValue: value })),
      because: "after a key",
    },
  },
  unavailable: {
    "it can be changed when read-only": {
      component: withProps(name, () => ({ readOnly: false })),
      because: "after keys when read-only",
    },
    "it can be focused when disabled": {
      component: withProps(name, () => ({ disabled: false })),
      because: "the button when disabled",
    },
  },
  form: {
    "it has no name in the form": {
      component: withProps(name, () => ({ name: undefined })),
      because: "disabled: false",
    },
    "it stays as it is when the form is reset": {
      component: (props: DateTimeInputProps) => (
        // The form does not hear of it.
        <div ref={(place) => place?.closest("form")?.addEventListener("reset", stop, true)}>
          <DateTimeInput {...props} />
        </div>
      ),
      because: "after a reset",
    },
  },
});
