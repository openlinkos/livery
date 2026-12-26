import type { TerminalSize } from "@openlinkos/livery-spec/runtime";
import type { Terminal as XTerm } from "@xterm/xterm";

/** The room for the scroll bar, in pixels. xterm.js draws it over the text. */
const scrollBar = 14;
/** Smaller than this, in pixels, nobody can read a recording. It is moved sideways instead. */
const smallestText = 10;

interface Box {
  readonly width: number;
  readonly height: number;
}

/** The room for letters, or nothing while the terminal is not shown. */
function roomIn(screen: HTMLElement): (Box & { readonly usualText: number }) | undefined {
  const style = getComputedStyle(screen);
  const pixels = (length: string) => Number.parseFloat(length);
  const width =
    screen.clientWidth -
    pixels(style.paddingInlineStart) -
    pixels(style.paddingInlineEnd) -
    scrollBar;
  const height =
    screen.clientHeight - pixels(style.paddingBlockStart) - pixels(style.paddingBlockEnd);
  // Neither is a number any more when the terminal has just been taken off the page.
  if (!(width > 0 && height > 0)) return undefined;
  return { width, height, usualText: pixels(style.fontSize) };
}

let pen: CanvasRenderingContext2D | null | undefined;

/**
 * The box of a letter when the text has this size, as xterm.js will make it: with the graphics card
 * a letter begins at a whole pixel. What is drawn now does not say it. It is rounded for the size
 * that it has, so letters that were chosen by it could go from one size to another and back in every
 * frame. And out of view, xterm.js draws a new size only when the browser is idle: columns that were
 * counted by the old one would be more in every frame.
 */
function letterOf(terminal: XTerm, size: number): Box {
  pen ??= document.createElement("canvas").getContext("2d");
  const { fontFamily = "monospace", lineHeight = 1 } = terminal.options;
  if (!pen) return { width: size * 0.6, height: size * 1.2 * lineHeight };
  pen.font = `${size}px ${fontFamily}`;
  const { width, fontBoundingBoxAscent, fontBoundingBoxDescent } = pen.measureText("W");
  const dots = devicePixelRatio;
  const isDrawnWithElements = terminal.element?.querySelector(".xterm-rows") != null;
  return {
    width: isDrawnWithElements ? width : Math.floor(width * dots) / dots,
    height:
      Math.floor(Math.ceil((fontBoundingBoxAscent + fontBoundingBoxDescent) * dots) * lineHeight) /
      dots,
  };
}

/** Gives a terminal as many columns and rows as there is room for. */
export function fillPlace(terminal: XTerm, screen: HTMLElement) {
  const room = roomIn(screen);
  if (!room) return;
  const letter = letterOf(terminal, terminal.options.fontSize ?? room.usualText);
  if (!letter.width || !letter.height) return;
  terminal.resize(
    Math.max(2, Math.floor(room.width / letter.width)),
    Math.max(1, Math.floor(room.height / letter.height)),
  );
}

/**
 * Makes the letters smaller when the lines, whose length is given, are longer than there is room for.
 * The terminal is as high as the highest of `sizes` needs, so that what stands below stays in place
 * while a recording goes from one to the next.
 */
export function shrinkText(
  terminal: XTerm,
  screen: HTMLElement,
  sizes: readonly TerminalSize[] = [],
) {
  const room = roomIn(screen);
  const { style } = terminal.element ?? {};
  if (!room || !style) return;
  const { usualText } = room;
  const smallest = Math.min(smallestText, usualText);
  const textFor = (columns: number) => {
    let size = usualText;
    // In halves of a pixel, so that it does not change with each pixel of the width.
    while (size > smallest && letterOf(terminal, size).width * columns > room.width) {
      size = Math.max(smallest, Math.ceil(size * 2 - 1) / 2);
    }
    return size;
  };
  const size = textFor(terminal.cols);
  if (size !== terminal.options.fontSize) terminal.options.fontSize = size;
  // Without the graphics card the text is drawn with elements, which take it from here.
  style.fontSize = `${size}px`;
  const heights = sizes.map(
    ({ columns, rows }) => rows * letterOf(terminal, textFor(columns)).height,
  );
  style.minHeight = heights.length > 1 ? `${Math.ceil(Math.max(...heights))}px` : "";
}
