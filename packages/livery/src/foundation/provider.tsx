"use client";

import { CSPProvider } from "@base-ui/react/csp-provider";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Tooltip } from "@base-ui/react/tooltip";
import type { IconSet, MotionSetting, TerminalSettings } from "@openlinkos/livery-spec/runtime";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
} from "react";
import type { Structure } from "./arrange.tsx";
import { useFocusKeeper } from "./focus.tsx";
import { neutralIcons } from "./glyphs.generated.ts";
import type { MessageOverrides } from "./messages.ts";
import { Turning, useMotion, useTurning } from "./motion/index.ts";
import { reportRulesOutsideLayers } from "./outside-layers.ts";

/** What a style package exports as `style`, beside its style sheet. */
export interface LiveryStyle {
  readonly name: string;
  readonly icons: IconSet;
  /** Only for a style that arranges the parts of a component in another way. */
  readonly structure?: Structure;
}

export interface LiveryProviderProps {
  readonly children: ReactNode;
  /** The style. It has to be the one whose style sheet is loaded. */
  readonly style?: LiveryStyle | undefined;
  /** Left out, the document keeps the `data-mode` it has. */
  readonly mode?: "light" | "dark" | "system" | undefined;
  /** Left out, the document keeps the `data-density` it has. */
  readonly density?: "comfortable" | "compact" | undefined;
  /** The language of the interface, such as `en` or `zh-CN`. Left out, the `lang` of the document. */
  readonly locale?: string | undefined;
  /**
   * The time zone in which moments are written and days begin, such as `Europe/Berlin` or `UTC`.
   * Left out, the one of the browser. Set it when everybody has to read the same times.
   */
  readonly timeZone?: string | undefined;
  /**
   * The moment that counts as now, such as `2026-03-01T08:00:00Z`, for pictures, tests and examples
   * that have to be the same every time. Left out, the clock of the computer.
   */
  readonly now?: string | undefined;
  /**
   * The direction of the text. Left out, the one of the language. Give it only to try the pages in
   * the other direction without a translation.
   */
  readonly direction?: "ltr" | "rtl" | undefined;
  /**
   * How much may move: `full` is everything that the style has, `reduced` only fades, and with
   * `none` everything is at its end at once, for tests and pictures. Left out, it is `full`, and
   * `reduced` for whoever has asked the system for less movement.
   */
  readonly motion?: MotionSetting | undefined;
  /**
   * How this person wants terminals to be: `textSize`, `font`, `palette`, `copyOnSelect`. It is kept
   * with the person, as the density is. What is left out is left to the style.
   */
  readonly terminal?: TerminalSettings | undefined;
  /** Words of components in other languages than English and Chinese, or in other words. */
  readonly messages?: MessageOverrides | undefined;
  /** The project's router. Called with the address for links within the product. */
  readonly navigate?: ((href: string) => void) | undefined;
}

interface LiveryContext {
  /** The name of the style. Another one can come while the page is open. */
  readonly style: string | undefined;
  readonly icons: IconSet;
  readonly structure: Structure;
  readonly locale: string;
  readonly timeZone: string | undefined;
  /** In milliseconds, when it stands still. */
  readonly now: number | undefined;
  readonly terminal: TerminalSettings;
  readonly messages: MessageOverrides;
  readonly navigate: ((href: string) => void) | undefined;
}

const rightToLeft = new Set(["ar", "dv", "fa", "he", "ps", "sd", "ug", "ur", "yi"]);

const documentLocale = () => globalThis.document?.documentElement.lang || "en";

const Context = createContext<LiveryContext>({
  style: undefined,
  icons: neutralIcons,
  structure: {},
  get locale() {
    return documentLocale();
  },
  timeZone: undefined,
  now: undefined,
  terminal: {},
  messages: {},
  navigate: undefined,
});

/** For components. A project sets these values with `LiveryProvider` and does not read them. */
export const useLivery = () => useContext(Context);

/**
 * A policy such as `style-src 'self'` refuses the `style` attributes in HTML that a server has sent,
 * and React does not write them again when it takes the HTML over. A script may write them.
 */
function writeRefusedStyles(): void {
  for (const element of document.querySelectorAll<HTMLElement | SVGElement>("[style]")) {
    if (element.style.length === 0) element.style.cssText = element.getAttribute("style") ?? "";
  }
}

/**
 * Stands once, around the whole product. This file of a project is the only one that knows which
 * style is used.
 */
export function LiveryProvider({
  children,
  style,
  mode,
  density,
  locale: chosen,
  timeZone,
  now,
  direction: given,
  motion = "full",
  terminal,
  messages,
  navigate: route,
}: LiveryProviderProps) {
  const locale = chosen ?? documentLocale();
  const direction = given ?? (rightToLeft.has(locale.split("-")[0] ?? "") ? "rtl" : "ltr");

  // First, so that the place of the focus is found among what is really there.
  useMotion(motion);
  const navigate = useTurning(route);
  useFocusKeeper();
  useLayoutEffect(writeRefusedStyles, []);
  useEffect(reportRulesOutsideLayers, []);

  // On the document and not on an element of our own, because overlays are children of the body.
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (mode === "system") delete root.dataset.mode;
    else if (mode) root.dataset.mode = mode;
    if (density) root.dataset.density = density;
    if (chosen) root.lang = chosen;
    if (chosen || given) root.dir = direction;
  }, [mode, density, chosen, given, direction]);

  const { textSize, font, palette, copyOnSelect } = terminal ?? {};
  const context = useMemo<LiveryContext>(
    () => ({
      style: style?.name,
      icons: style?.icons ?? neutralIcons,
      structure: style?.structure ?? {},
      locale,
      timeZone,
      now: now === undefined ? undefined : Date.parse(now),
      terminal: { textSize, font, palette, copyOnSelect },
      messages: messages ?? {},
      navigate,
    }),
    // By its values, because a project writes the settings anew at each render.
    [style, locale, timeZone, now, textSize, font, palette, copyOnSelect, messages, navigate],
  );

  return (
    <Context value={context}>
      {/* React Aria adds a style element unless one with this id is there. base.css has its rule. */}
      <meta id="react-aria-pressable-style" />
      <CSPProvider disableStyleElements>
        <DirectionProvider direction={direction}>
          {/* So that the second tooltip in a row comes without waiting. */}
          <Tooltip.Provider>
            <Turning>{children}</Turning>
          </Tooltip.Provider>
        </DirectionProvider>
      </CSPProvider>
    </Context>
  );
}
