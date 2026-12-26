import { type Flaw, meddled, withProps } from "../flaws.tsx";

/** The flaws for `gaugeChecks`, which `Meter` and `Progress` share. */
export function gaugeFlaws(name: "Meter" | "Progress") {
  const part = (root: HTMLElement, wanted: string) =>
    root.querySelector<HTMLElement>(`[data-livery="${name.toLowerCase()}.${wanted}"]`);
  return {
    semantics: {
      "it has no name when the label is hidden": {
        component: meddled(name, (root, { labelPosition }) => {
          if (labelPosition === "hidden") root.removeAttribute("aria-label");
        }),
        because: "hidden",
      },
      "it does not say what it can reach": {
        component: withProps(name, () => ({ max: undefined })),
        because: "aria-valuemin, now and max",
      },
    },
    figures: {
      "it writes what is measured as a plain number": {
        component: withProps(name, () => ({ measure: "number" })),
        because: "shown for",
      },
      "it says something else than it shows": {
        component: meddled(name, (root) => root.setAttribute("aria-valuetext", "42")),
        because: "said for",
      },
    },
    length: {
      "it fills more than there is": {
        component: meddled(name, (root, { value, max }) => {
          const share = Number(value) / Number(max ?? 100);
          const [track, fill] = [part(root, "track"), part(root, "fill")];
          if (track) track.style.display = "flex";
          if (fill) fill.style.cssText = `flex: none; inline-size: ${share * 100}%`;
        }),
        because: "share for 70 of 64",
      },
      "it does not say when it is too much": {
        component: withProps(name, ({ value, max }) => ({
          value: Math.min(Number(value), Number(max ?? 100)),
        })),
        because: "more than the limit",
      },
    },
    status: {
      "it only has a colour": {
        component: meddled(name, (root) => part(root, "mark")?.replaceChildren()),
        because: "marks that look different",
      },
      "it does not say it": {
        component: meddled(name, (root) => {
          const said = root.getAttribute("aria-valuetext") ?? "";
          root.setAttribute("aria-valuetext", said.split(",")[0] ?? "");
        }),
        because: "statuses that sound different",
      },
    },
  } as const satisfies Record<string, Record<string, Flaw>>;
}
