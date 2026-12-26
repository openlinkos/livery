/**
 * What is the same in every style, because behaviour depends on it. The base writes the layers as
 * custom properties. A media or container condition cannot read a property, so style sheets repeat
 * the breakpoints as they stand here, and a test compares them.
 */
export const constants = {
  /** Values of `z-index`. Within a layer the later element is on top. */
  layers: {
    sticky: { value: 10, use: "Heads and columns that stay while the rest scrolls." },
    overlay: {
      value: 100,
      use: "Everything of the families overlay and dialog, tooltips included.",
    },
    toast: { value: 200, use: "Toasts, which a dialog must not cover." },
  },
  /** Below a width, content is arranged for less room. */
  breakpoints: {
    narrow: { value: "40rem", use: "Below it: one column, and dialogs fill the window." },
    medium: { value: "64rem", use: "Below it: the sidebar is hidden behind a button." },
  },
  /** Smallest width and height, in CSS pixels, of what a pointer has to hit (WCAG 2.5.8). */
  target: 24,
  /** The smallest letters, in CSS pixels, whatever a rule, a scale or a density makes of them. */
  smallestText: 11,
} as const;
