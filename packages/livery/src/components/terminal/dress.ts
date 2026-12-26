import { terminal as definition, partAttributes } from "@openlinkos/livery-spec/runtime";
import type { Terminal } from "@xterm/xterm";
import { report } from "../../foundation/index.ts";
import { ansiColor } from "./colors.ts";

/*
 * xterm.js brings a style sheet of its own, adds up to three style elements to the page (one for the
 * scroll bar, and two when it draws without WebGL) and writes style attributes. A page with the
 * policy `style-src 'self'` lets none of that through. So nothing of it is let out, and the elements
 * are dressed here one by one, through the object model, which the policy allows. What a style may
 * change is a part, and has its rules in terminal.css. The rest is how xterm.js works and is of no
 * concern to a style.
 */

type Look = Partial<Record<keyof CSSStyleDeclaration, string>>;

const fill: Look = { position: "absolute", inset: "0" };

/** How the elements of xterm.js have to look for it to work, by their classes. */
const looks: Readonly<Record<string, Look>> = {
  // As wide as its lines when these are wider than the room, as in a recording.
  xterm: {
    position: "relative",
    minWidth: "100%",
    width: "max-content",
    outline: "none",
    userSelect: "none",
    webkitUserSelect: "none",
  },
  "xterm-viewport": fill,
  "xterm-screen": { position: "relative" },
  "xterm-helpers": { position: "absolute", top: "0", zIndex: "5" },
  // It is over the cursor, one letter in size, because an input method shows its words there. From
  // the first letter on, xterm.js moves it with the cursor.
  "xterm-helper-textarea": {
    position: "absolute",
    top: "0",
    left: "0",
    width: "1ch",
    height: "1lh",
    zIndex: "-5",
    margin: "0",
    padding: "0",
    border: "0",
    outline: "none",
    opacity: "0",
    overflow: "hidden",
    resize: "none",
    whiteSpace: "nowrap",
  },
  "xterm-char-measure-element": {
    position: "absolute",
    top: "0",
    left: "-9999em",
    display: "inline-block",
    visibility: "hidden",
    lineHeight: "normal",
  },
  // The text for screen readers. It has to be in the page and not to be seen: the canvas shows it.
  "xterm-accessibility": { ...fill, zIndex: "10", clipPath: "inset(50%)", pointerEvents: "none" },
  "xterm-accessibility-tree": { whiteSpace: "pre" },
  "live-region": { position: "absolute", width: "1px", height: "1px", overflow: "hidden" },
  // Without WebGL the text is drawn with elements.
  "xterm-rows": {
    color: "var(--lv-color-terminal-foreground)",
    font: "inherit",
    fontKerning: "none",
    pointerEvents: "none",
    whiteSpace: "pre",
  },
  "xterm-selection": {
    position: "absolute",
    top: "0",
    left: "0",
    zIndex: "1",
    pointerEvents: "none",
  },
};

const lines = ["", "", "double ", "wavy ", "dotted ", "dashed "];

/** A piece of text that is drawn with an element. Its classes say how the program wants it. */
function dressText(span: HTMLElement) {
  const { style, classList } = span;
  Object.assign(style, { display: "inline-block", height: "100%", verticalAlign: "top" });
  const decorations: string[] = [];
  let underline = "";
  for (const name of classList) {
    const [, kind, digits] = /^xterm-(fg|bg|underline)-(\d+)$/.exec(name) ?? [];
    const index = Number(digits);
    // One past the 256 colours: the two default ones, the other way round.
    if (kind === "fg") {
      style.color = index > 255 ? "var(--lv-color-terminal-background)" : ansiColor(index);
    }
    if (kind === "bg") {
      style.backgroundColor =
        index > 255 ? "var(--lv-color-terminal-foreground)" : ansiColor(index);
    }
    if (kind === "underline") {
      decorations.push("underline");
      underline = lines[index] ?? "";
    }
  }
  if (classList.contains("xterm-overline")) decorations.push("overline");
  if (classList.contains("xterm-strikethrough")) decorations.push("line-through");
  if (decorations.length > 0) style.textDecorationLine = decorations.join(" ");
  if (underline) style.textDecorationStyle = underline.trim();
  if (classList.contains("xterm-bold")) style.fontWeight = "bold";
  if (classList.contains("xterm-italic")) style.fontStyle = "italic";
  if (classList.contains("xterm-dim")) style.opacity = "0.6";
  if (classList.contains("xterm-decoration-top")) {
    Object.assign(style, { position: "relative", zIndex: "2" });
  }
  const cursor = "var(--lv-color-terminal-cursor)";
  if (classList.contains("xterm-cursor-block")) {
    Object.assign(style, { color: "var(--lv-color-terminal-background)", backgroundColor: cursor });
  }
  if (classList.contains("xterm-cursor-outline")) {
    Object.assign(style, { outline: `1px solid ${cursor}`, outlineOffset: "-1px" });
  }
  if (classList.contains("xterm-cursor-bar")) style.boxShadow = `1px 0 0 ${cursor} inset`;
  if (classList.contains("xterm-cursor-underline")) {
    style.boxShadow = `0 -1px 0 ${cursor} inset`;
  }
}

function dressOne(element: HTMLElement) {
  const { classList, parentElement, style } = element;
  const parent = parentElement?.classList;
  for (const name of classList) Object.assign(style, looks[name]);

  if (classList.contains("xterm")) {
    // A program that listens to the mouse, or a link under it.
    style.cursor = classList.contains("xterm-cursor-pointer")
      ? "pointer"
      : classList.contains("enable-mouse-events")
        ? "default"
        : "text";
  }
  // What an input method shows on the way to a word.
  if (classList.contains("composition-view")) {
    Object.assign(style, {
      position: "absolute",
      display: classList.contains("active") ? "block" : "none",
      zIndex: "1",
      backgroundColor: "var(--lv-color-terminal-foreground)",
      color: "var(--lv-color-terminal-background)",
      whiteSpace: "nowrap",
    });
  }
  if (classList.contains("scrollbar")) {
    const shown = classList.contains("visible");
    Object.assign(style, {
      zIndex: "11",
      cursor: "default",
      opacity: shown ? "1" : "0",
      pointerEvents: shown ? "auto" : "none",
    });
  }
  if (element.localName === "canvas") Object.assign(style, { ...fill, inset: "0 auto auto 0" });
  if (parent?.contains("xterm-accessibility-tree")) style.width = "fit-content";
  if (parent?.contains("xterm-selection")) {
    style.position = "absolute";
    style.backgroundColor = "var(--lv-color-terminal-selection)";
  }
  if (element.localName === "span" && element.closest(".xterm-rows")) dressText(element);

  const part = classList.contains("xterm-helper-textarea")
    ? "input"
    : classList.contains("slider")
      ? "slider"
      : undefined;
  if (part) {
    for (const [name, value] of Object.entries(partAttributes(definition, part))) {
      if (value !== undefined) element.setAttribute(name, value);
    }
  }
}

function dress(node: Node) {
  if (!(node instanceof HTMLElement)) return;
  dressOne(node);
  for (const inner of node.querySelectorAll<HTMLElement>("*")) dressOne(inner);
}

/** Dresses everything that xterm.js has put into an element and will put there. */
export function keepDressed(element: HTMLElement): () => void {
  dress(element);
  // It is told of a change before the browser draws it.
  const observer = new MutationObserver((changes) => {
    for (const { type, target, addedNodes } of changes) {
      if (type === "attributes") dressOne(target as HTMLElement);
      else for (const node of addedNodes) dress(node);
    }
  });
  observer.observe(element, { childList: true, subtree: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** The document as xterm.js gets it: whatever it makes there obeys the policy. */
const obedientDocument = (): Document =>
  new Proxy(document, {
    get(target, name) {
      if (name === "createElement") {
        return (element: string) => {
          // It writes its rules into a comment and is none the wiser.
          if (element === "style") return document.createComment("");
          const made = target.createElement(element);
          return element === "span" ? withoutStyleAttribute(made) : made;
        };
      }
      const value: unknown = Reflect.get(target, name, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });

/** The policy allows a style that is set through the object model, and not one in an attribute. */
function withoutStyleAttribute(element: HTMLElement): HTMLElement {
  const setAttribute = element.setAttribute.bind(element);
  element.setAttribute = (name, value) => {
    if (name === "style") element.style.cssText = value;
    else setAttribute(name, value);
  };
  return element;
}

/**
 * The version of xterm.js that the fields below were read in. A test compares it with the installed
 * one. Before it is changed: read `CoreBrowserTerminal.open` and `DomRendererRowFactory` in the new
 * version, and look whether `documentOverride` is enough by now.
 */
export const writtenFor = "6.0.0";

/** What is used here of the inside of xterm.js. Its own addons reach it in the same way. */
interface Inside {
  readonly _core?: {
    readonly onWillOpen?: (listener: () => void) => unknown;
    readonly _coreBrowserService?: { mainDocument: Document };
    readonly _renderService?: {
      readonly _renderer?: {
        readonly value?: {
          readonly _rowFactory?: { _document: Document };
          readonly _charAtlas?: { readonly _tmpCanvas?: HTMLCanvasElement };
        };
      };
    };
  };
}

/**
 * Makes a terminal ask for all its elements at a document that keeps to `style-src 'self'`. xterm.js
 * has the option `documentOverride` for that, and forgets it in two places:
 *
 * - In `open` it writes `a ?? b ? c : d` and means `a ?? (b ? c : d)`, so the scroll bar and the
 *   layer for screen readers come from the document of the window. The service that holds it exists
 *   when `onWillOpen` fires, and neither of the two does yet.
 * - What draws the text without WebGL gets the global `document`.
 *
 * Both are set right on the one terminal, and nothing is changed for the rest of the page. The
 * version of xterm.js is pinned. When a project forces another one that has no such fields, the
 * terminal still works, and the policy refuses the look of its scroll bar. The check `policy` of the
 * suite notices everything that xterm.js writes past this.
 */
export function keepPolicy(terminal: Terminal) {
  const override = obedientDocument();
  terminal.options.documentOverride = override;
  const { _core: core } = terminal as unknown as Inside;
  const unknown = () =>
    report(`Terminal is written for xterm.js ${writtenFor}. This is another one.`);
  if (core?.onWillOpen) {
    core.onWillOpen(() => {
      if (core._coreBrowserService?.mainDocument) core._coreBrowserService.mainDocument = override;
      else unknown();
    });
  } else unknown();
  return {
    /** To be called when xterm.js has begun to draw with elements. */
    drawsWithElements() {
      const rows = core?._renderService?._renderer?.value?._rowFactory;
      if (rows?._document) rows._document = override;
      else unknown();
    },
  };
}

/**
 * With the graphics card, xterm.js draws each letter once and keeps it. In idle time it does so ahead
 * for the letters that have not been shown yet, on a canvas that is not in the page. How a page has
 * its letters smoothed does not reach that one, and on a Mac they come out bolder than the others. So
 * the canvas hangs in the terminal before the first idle moment. To be called when there is a new one.
 */
export function keepLetters(terminal: Terminal) {
  // It is told before the new one is in its place.
  queueMicrotask(() => {
    const { _core: core } = terminal as unknown as Inside;
    const canvas = core?._renderService?._renderer?.value?._charAtlas?._tmpCanvas;
    if (!canvas || canvas.isConnected) return;
    canvas.style.display = "none";
    terminal.element?.querySelector(".xterm-screen")?.append(canvas);
  });
}
