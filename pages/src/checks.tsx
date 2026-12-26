// Checks every screen of a page set in a real browser. The base runs it, and every style does.
import { LiveryProvider, type LiveryStyle } from "@openlinkos/livery";
import { settled } from "@openlinkos/livery-conformance";
import { layoutProblems, writeLayoutProblems } from "@openlinkos/livery-spec/layout";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import type { PageSet } from "./page-set.ts";

/** How a person has it. What is left out is as usual: a wide window, light, comfortable, English. */
export interface ScreenView {
  /** Pixels between the sides of the window. */
  readonly width?: number;
  readonly mode?: "light" | "dark";
  readonly density?: "comfortable" | "compact";
  readonly locale?: string;
  readonly direction?: "ltr" | "rtl";
  /** What the package of a style exports for programs: its icons, and how it arranges parts. */
  readonly style?: LiveryStyle;
}

/** The widths at which a layout is checked: a desktop, a tablet or half a desktop, a phone. */
export const widths = { wide: 1440, middle: 1024, narrow: 390 } as const;

/** What a screen has to do. Each completes “has to”. */
const requirements = {
  /** Nothing is cut, squeezed, on top of each other or outside, as `layoutProblems` says. */
  layout: "have room for everything that is on it",
  /** Whole pages also follow the advice of axe on headings and landmarks. */
  accessibility: "pass axe",
} as const;

/**
 * Registers one test for each screen of the set. Each shows the screen, and fails when React
 * reports an error, when there is not exactly one main title, or when the check finds something.
 * The style sheets have to be in the document already.
 */
export function checkScreens(
  { manifest, Show }: PageSet,
  check: keyof typeof requirements,
  view: ScreenView = {},
): void {
  const { width = widths.wide, mode = "light", density = "comfortable", direction = "ltr" } = view;
  const locale = view.locale ?? manifest.locales[0];
  const name = [`${width} px`, mode, density, locale, direction].join(", ");

  describe(`${manifest.name}, ${name}`, () => {
    afterEach(() => vi.restoreAllMocks());

    test.each(manifest.screens)(`$id has to ${requirements[check]}`, async ({ id }) => {
      const errors = vi.spyOn(console, "error");
      await page.viewport(width, width < 600 ? 844 : 900);
      await render(
        <LiveryProvider
          mode={mode}
          density={density}
          locale={locale}
          direction={direction}
          now={manifest.now}
          timeZone={manifest.timeZone}
          style={view.style}
        >
          <Show screen={id} locale={locale} />
        </LiveryProvider>,
      );
      await settled();
      expect(errors.mock.calls, "errors in the console").toEqual([]);
      const titles = [...document.querySelectorAll("h1")].map(({ textContent }) => textContent);
      expect(titles, "main titles").toEqual([expect.stringMatching(/\S/)]);

      if (check === "layout") {
        // A chart and a long list draw again when they know their size.
        await vi.waitFor(() => {
          const problems = layoutProblems();
          if (problems.length > 0) throw new Error(`\n${writeLayoutProblems(problems)}`);
        });
        return;
      }
      const { violations } = await axe.run({
        include: [document.body],
        // Base UI puts these around what is open. They take the focus only to pass it on.
        exclude: ["[data-base-ui-focus-guard]"],
      });
      const found = violations.flatMap(({ id, nodes }) =>
        nodes.map(
          ({ html, failureSummary }) => `${id}: ${html.slice(0, 200)}\n  ${failureSummary}`,
        ),
      );
      expect(found.join("\n"), "axe").toBe("");
    });
  });
}
