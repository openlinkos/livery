import "@openlinkos/livery/base.css";
import { Toasts, toast } from "@openlinkos/livery";
import { suites } from "@openlinkos/livery-conformance";
import type { ToastMessage } from "@openlinkos/livery-spec";
import { expect, test, vi } from "vitest";
import { cleanup, render } from "vitest-browser-react";
import { type Flaw, noticesFlaws, onceOpen, set, spoiled } from "../flaws.tsx";

/** The right place, with other messages than were said. */
const saying = (change: (message: ToastMessage) => ToastMessage) => ({
  component: Toasts as Flaw["component"],
  functions: { toast: (message: ToastMessage) => toast(change(message)) },
});

/** The right messages, with something done to the place whenever it changes. */
const placed = (meddle: (root: HTMLElement) => void) => spoiled("Toasts", meddle);

const first = (root: Element, part: string) =>
  root.querySelector<HTMLElement>(`[data-livery="toasts.${part}"]`);

noticesFlaws(suites.toasts, {
  region: {
    "it has no name": {
      component: placed((root) => set(root, "aria-label", null)),
      because: "accessible name",
    },
    "nobody hears it": {
      component: placed((root) => set(root, "aria-live", "off")),
      because: "aria-live",
    },
    "it takes the focus": {
      component: placed((root) => first(root, "toast")?.focus()),
      because: "the focus stays where it is",
    },
  },
  status: {
    "the status is only a colour": {
      component: placed((root) => {
        const icon = root.querySelector("[data-livery='toasts.mark'] svg");
        set(icon, "aria-label", null);
        set(icon, "role", "presentation");
      }),
      because: "accessible name",
    },
    "all are the same": {
      ...saying(({ title }) => ({ title })),
      because: "the status",
    },
  },
  time: {
    "a failure disappears": {
      ...saying(({ title }) => ({ title, status: "success" })),
      because: "what stays",
    },
    "nothing disappears": {
      ...saying(({ title }) => ({ title, status: "warning" })),
      because: "after 7 seconds",
    },
  },
  pause: {
    "it goes from under the pointer": {
      component: placed((root) => {
        const button = first(root, "close")?.querySelector("button");
        if (!button || button.dataset.seen) return;
        button.dataset.seen = "yes";
        setTimeout(() => button.click(), 5_000);
      }),
      because: "messages under the pointer",
    },
  },
  action: {
    "it is called twice": {
      ...saying(({ action, ...message }) => ({
        ...message,
        action: action && {
          ...action,
          onPress: () => {
            action.onPress();
            action.onPress();
          },
        },
      })),
      because: "what onPress gave",
    },
    "it stays": {
      ...saying(({ action, ...message }) => {
        const again = () => {
          action?.onPress();
          toast({ ...message, title: "Again", action: { label: "Undo", onPress: again } });
        };
        return { ...message, action: { label: "Undo", onPress: again } };
      }),
      because: "messages that are left",
    },
  },
  close: {
    "the button has no name": {
      component: placed((root) => set(root.querySelector("button"), "aria-label", null)),
      because: "accessible name",
    },
    "the button does nothing": {
      component: placed((root) => {
        const button = root.querySelector("button");
        if (button) button.onclick = (event) => event.stopPropagation();
      }),
      because: "messages that are left",
    },
  },
  keyboard: {
    "F6 does nothing": {
      component: onceOpen("Toasts", (root) => {
        root.addEventListener("focus", () => root.blur());
      }),
      because: "focus after F6",
    },
    "Escape does nothing": {
      component: placed((root) => {
        root.onkeydown = (event) => event.stopPropagation();
      }),
      because: "messages that are left",
    },
  },
  several: {
    "the same message is there twice": {
      ...saying(({ title }) => ({ title, action: { label: "Undo", onPress: () => {} } })),
      because: "the messages",
    },
    "there are more than three": {
      component: placed((root) => {
        if (!root.textContent?.includes("Four") || root.querySelector("#fourth")) return;
        const fourth = document.createElement("div");
        fourth.id = "fourth";
        fourth.dataset.livery = "toasts.title";
        root.append(fourth);
      }),
      because: "the last three",
    },
  },
  kept: {
    "a fourth closes a failure": {
      component: placed((root) => {
        if (!root.textContent?.includes("Four")) return;
        for (const toast of root.querySelectorAll("[data-livery='toasts.toast']")) {
          if (!toast.textContent?.includes("Two")) continue;
          toast.querySelector<HTMLElement>("[data-livery='toasts.close'] button")?.click();
        }
      }),
      because: "with one too many",
    },
    "a failure goes like any other": {
      ...saying(({ title }) => ({ title })),
      because: "with one that goes by itself",
    },
  },
  early: {
    "it is lost": {
      component: Toasts as Flaw["component"],
      functions: {
        toast: (message: ToastMessage) => {
          if (document.querySelector("[data-livery=toasts]")) toast(message);
        },
      },
      because: "the messages",
    },
  },
  dialog: {
    "the dialog hides it": {
      component: placed((root) => {
        if (document.querySelector("[data-livery=dialog]")) set(root, "inert", "");
      }),
      because: "hidden by the dialog",
    },
  },
});

test("a message without a place is reported, and shown when there is one", async () => {
  await cleanup();
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    toast({ title: "Nobody sees this" });
    await expect.poll(() => error.mock.calls.length, { timeout: 2_000 }).toBe(1);
    expect(error.mock.calls[0]?.[0]).toContain("<Toasts />");
  } finally {
    error.mockRestore();
  }
  const { getByText } = await render(<Toasts />);
  await expect.element(getByText("Nobody sees this")).toBeVisible();
});
