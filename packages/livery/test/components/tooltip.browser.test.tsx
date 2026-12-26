import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { always, beside, meddled, noticesFlaws, set } from "../flaws.tsx";

const tip = () => document.querySelector<HTMLElement>("[data-livery=tooltip]");

/** Does something to the tip whenever it is there. */
const withTip = (meddle: (tip: HTMLElement) => void) =>
  beside("Tooltip", () => {
    const observer = new MutationObserver(() => {
      const found = tip();
      if (found) meddle(found);
      observer.takeRecords();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  });

noticesFlaws(suites.tooltip, {
  words: {
    "the keyboard does not reach them": {
      component: meddled("Tooltip", (words) => set(words, "tabindex", "-1")),
      because: "focus after Tab",
    },
    "the tip says something else": {
      component: withTip((found) => {
        if (found.textContent !== "Other") found.textContent = "Other";
      }),
      because: "the tip",
    },
  },
  button: {
    "the button does not explain itself": {
      component: meddled("Tooltip", (button) => button.removeAttribute("aria-describedby")),
      because: "accessible description",
    },
    "the tip stays": {
      component: withTip((found) => {
        if (document.querySelector("#copy")) return;
        const copy = found.cloneNode(true) as HTMLElement;
        copy.id = "copy";
        document.querySelector("[data-conformance-stage]")?.append(copy);
      }),
      because: "parts that are open",
    },
  },
  description: {
    "it is read only while the tip is there": {
      component: meddled("Tooltip", (words) =>
        always(words, () => set(words, "aria-describedby", null)),
      ),
      because: "accessible description",
    },
  },
  "said-once": {
    "it is read twice": {
      component: meddled("Tooltip", (button) =>
        always(button, () => set(button, "aria-describedby", "name")),
      ),
      because: "what is read beside the name",
    },
  },
  pointer: {
    "it goes when the pointer moves": {
      component: withTip((found) => {
        found.addEventListener("pointerenter", () => {
          found.dataset.livery = "gone";
        });
      }),
      because: "the tip under the pointer",
    },
  },
  above: {
    "it is under the dialog": {
      component: withTip((found) => {
        const place = found.parentElement;
        if (place) place.style.zIndex = "auto";
      }),
      because: "what is seen in its middle",
    },
  },
});
