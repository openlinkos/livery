import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

noticesFlaws(suites.skeleton, {
  words: {
    "it is not read": {
      component: meddled("Skeleton", (root) => root.removeAttribute("role")),
      because: "role",
    },
    "it does not say what": {
      component: withProps("Skeleton", () => ({ label: undefined })),
      because: "what is read",
    },
    "the bars are read": {
      component: meddled("Skeleton", (root) => {
        for (const entry of root.children) entry.removeAttribute("aria-hidden");
      }),
      because: "a hidden entry",
    },
  },
  count: {
    "it has its own number": {
      component: withProps("Skeleton", () => ({ count: 3 })),
      because: "entries of text",
    },
    "it can be empty": {
      component: meddled("Skeleton", (root, { count }) => {
        if (count === 0) root.replaceChildren();
      }),
      because: "for 0",
    },
  },
  wait: {
    "it is there at once": {
      component: meddled("Skeleton", (root) => {
        root.style.animation = "none";
      }),
      because: "seen at once",
    },
    "it never appears": {
      component: meddled("Skeleton", (root) => {
        root.style.opacity = "0";
      }),
      because: "seen after a second",
    },
    "it takes its place late": {
      component: meddled("Skeleton", (root) => {
        root.style.blockSize = "0";
      }),
      because: "the height at the start",
    },
  },
});
