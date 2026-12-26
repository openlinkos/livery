import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`[data-livery="list-detail.${name}"]`);

noticesFlaws(suites.listDetail, {
  beside: {
    "the detail stands under the list": {
      component: meddled("ListDetail", (root) =>
        root.style.setProperty("flex-direction", "column"),
      ),
      because: "the detail after the list",
    },
    "the way back is always there": {
      component: meddled("ListDetail", (root) =>
        part(root, "back")?.style.setProperty("display", "flex"),
      ),
      because: "a way back that nobody needs",
    },
  },
  line: {
    "it is as wide as what is in it, which is nothing": {
      component: meddled("ListDetail", (root) => root.style.setProperty("inline-size", "auto")),
      because: "width",
    },
  },
  alone: {
    "the list stays above the detail": {
      component: meddled("ListDetail", (root) =>
        part(root, "list")?.style.setProperty("display", "block"),
      ),
      because: "the list behind the detail",
    },
    "the way back does nothing": {
      component: withProps("ListDetail", () => ({ onClose: () => {} })),
      because: "what onClose gave",
    },
  },
  focus: {
    "the detail always takes it": {
      component: spoiled("ListDetail", (root) => part(root, "detail")?.focus()),
      because: "with room",
    },
    "nothing is announced": {
      component: spoiled("ListDetail", (root) => {
        const status = root.querySelector('[role="status"]');
        if (status?.textContent) status.textContent = "";
      }),
      because: "announced",
    },
    "it is lost with the list": {
      component: spoiled("ListDetail", (root) => {
        if (document.activeElement === part(root, "detail")) part(root, "detail")?.blur();
      }),
      because: "without room",
    },
  },
  scrolling: {
    "it is as long as it is": {
      component: meddled("ListDetail", (root) =>
        part(root, "detail")?.style.setProperty("max-block-size", "none"),
      ),
      because: "height",
    },
    "the next one begins where the last one was left": {
      component: spoiled("ListDetail", (root) => {
        const detail = part(root, "detail");
        if (detail) detail.scrollTo = () => {};
      }),
      because: "another one",
    },
  },
  empty: {
    "it keeps the room free": {
      component: meddled("ListDetail", (root) =>
        part(root, "list")?.style.setProperty("max-inline-size", "50%"),
      ),
      because: "width of the list",
    },
  },
});
