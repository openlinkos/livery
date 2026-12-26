import type { TerminalSettings, TerminalSize } from "@openlinkos/livery-spec/runtime";
import type { Terminal as XTerm } from "@xterm/xterm";
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { toPixels, useTokens } from "../../foundation/index.ts";
import { terminalRoles, themeOf } from "./colors.ts";
import { keepDressed, keepLetters, keepPolicy } from "./dress.ts";
import { findAddresses, linksOf } from "./links.ts";

/** Lines that are kept after they have scrolled out. */
const scrollback = 5000;
/** Programs choose colours without knowing the ground. xterm.js moves those that cannot be read. */
const leastContrast = (palette: string | undefined) => (palette === "contrast" ? 7 : 4.5);
/** How high the box of a letter is in most fonts, in parts of its size. */
const letterHeight = 1.2;

interface Settings {
  readonly label: string;
  readonly describedBy: string | undefined;
  /** The size to begin with. */
  readonly size: TerminalSize | undefined;
  readonly locked: boolean;
  /** Whether screen readers are left alone with what is written. */
  readonly quiet: boolean;
  readonly tooMuch: string;
  /** What the person has chosen for terminals. */
  readonly person: TerminalSettings;
  /** Makes the terminal fit its place, or the other way round. One function as long as that lasts. */
  readonly place: (terminal: XTerm, screen: HTMLElement) => void;
}

/** A terminal in an element. Undefined until it is there. */
export function useXterm(
  screen: RefObject<HTMLElement | null>,
  { label, describedBy, size, locked, quiet, tooMuch, person, place }: Settings,
): XTerm | "failed" | undefined {
  const [terminal, setTerminal] = useState<XTerm | "failed">();
  const start = useRef({ size, locked, tooMuch });
  useLayoutEffect(() => {
    start.current = { size, locked, tooMuch };
  });

  useEffect(() => {
    const element = screen.current;
    if (!element) return;
    let over = false;
    let close: (() => void) | undefined;
    import("./engine.ts").then(
      (engine) => {
        if (over) return;
        const { size, locked, tooMuch } = start.current;
        engine.Terminal.strings.tooMuchOutput = tooMuch;
        const made = new engine.Terminal({
          ...(size && { cols: size.columns, rows: size.rows }),
          cursorInactiveStyle: "outline",
          disableStdin: locked,
          screenReaderMode: true,
          scrollback,
        });
        const links = linksOf(made);
        made.options.linkHandler = links;
        findAddresses(made, links);
        openWith(made, element, engine.WebglAddon);
        const undress = keepDressed(element);
        close = () => {
          const canvases = [...element.querySelectorAll("canvas")];
          undress();
          made.dispose();
          for (const canvas of canvases) giveBack(canvas.getContext("webgl2"));
        };
        setTerminal(made);
      },
      () => {
        if (!over) setTerminal("failed");
      },
    );
    return () => {
      over = true;
      close?.();
      setTerminal(undefined);
    };
  }, [screen]);

  const ready = typeof terminal === "object" ? terminal : undefined;

  const { palette, font, textSize } = person;
  const values = useTokens(screen, terminalRoles, palette);
  const fonts = useFonts();
  // biome-ignore lint/correctness/useExhaustiveDependencies: the letters are measured again when a font has arrived, and when a person has chosen others
  useLayoutEffect(() => {
    const element = screen.current;
    if (!ready || !values || !element) return;
    const { fontFamily, fontSize, fontWeight, lineHeight } = getComputedStyle(element);
    const pixels = toPixels(fontSize);
    Object.assign(ready.options, {
      theme: themeOf(values),
      minimumContrastRatio: leastContrast(palette),
      fontFamily,
      fontWeight,
      // The letters are measured when the size changes, and only then.
      fontSize: pixels + 1,
      lineHeight: Math.max(1, toPixels(lineHeight) / pixels / letterHeight),
    });
    ready.options.fontSize = pixels;
    place(ready, element);
    let next = 0;
    const again = () => {
      // A recording is as high as its letters are. Changed here, its own size would ask again in the
      // same frame, and the browser calls that a loop.
      cancelAnimationFrame(next);
      next = requestAnimationFrame(() => place(ready, element));
    };
    const observer = new ResizeObserver(again);
    observer.observe(element);
    // One that has the size of somebody else can get another.
    const resized = ready.onResize(again);
    return () => {
      cancelAnimationFrame(next);
      observer.disconnect();
      resized.dispose();
    };
  }, [ready, values, fonts, screen, place, palette, font, textSize]);

  useLayoutEffect(() => {
    if (!ready?.textarea || !ready.element) return;
    ready.options.disableStdin = locked;
    ready.textarea.setAttribute("aria-label", label);
    if (describedBy) ready.textarea.setAttribute("aria-describedby", describedBy);
    else ready.textarea.removeAttribute("aria-describedby");
    ready.element.querySelector('[role="list"]')?.setAttribute("aria-label", label);
    // Left to itself, xterm.js interrupts whatever is being read.
    ready.element.querySelector("[aria-live]")?.setAttribute("aria-live", quiet ? "off" : "polite");
  }, [ready, label, describedBy, locked, quiet]);

  return terminal;
}

/** A number that changes when the fonts of the page have arrived. */
function useFonts() {
  const [arrived, setArrived] = useState(0);
  useEffect(() => {
    const arrive = () => setArrived((before) => before + 1);
    document.fonts.addEventListener("loadingdone", arrive);
    return () => document.fonts.removeEventListener("loadingdone", arrive);
  }, []);
  return arrived;
}

/**
 * Opens a terminal that draws with the graphics card. Where there is none, or when the browser takes
 * it away because too many places on the page want it, xterm.js draws with elements.
 */
function openWith(
  terminal: XTerm,
  element: HTMLElement,
  Addon: typeof import("@xterm/addon-webgl").WebglAddon,
) {
  const policy = keepPolicy(terminal);
  // Asked first, because the addon would only complain in the console.
  const asked = document.createElement("canvas").getContext("webgl2");
  giveBack(asked);
  if (asked) {
    const addon = new Addon();
    addon.onContextLoss(() => {
      addon.dispose();
      policy.drawsWithElements();
    });
    addon.onChangeTextureAtlas(() => keepLetters(terminal));
    terminal.loadAddon(addon);
  }
  terminal.open(element);
  if (!asked) policy.drawsWithElements();
}

/**
 * Gives back a place on the graphics card. A browser has about sixteen for a page, and would keep
 * each until it tidies up its memory. When there are too many, it takes the oldest away, also from a
 * terminal that somebody looks at.
 */
function giveBack(place: WebGL2RenderingContext | null) {
  place?.getExtension("WEBGL_lose_context")?.loseContext();
}
