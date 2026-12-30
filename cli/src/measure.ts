import type { Option } from "./options.ts";

/**
 * What runs inside a page and measures it. `install` is sent there as text, so it knows nothing of this file
 * around it, and everything it needs stands in it. It changes nothing that a person could see.
 */

/** What was measured at one place of a page. */
export interface Measured {
  rule: string;
  /** Finds the same cause again on another page: the element and those around it by their classes. */
  key: string;
  /** The element, by the number under which the page keeps it. Below zero when it is no element. */
  ref: number;
  /** How a person recognises it. */
  element: string;
  measured: string;
  required: string;
  /** What helps to correct it, such as a value that would do. */
  hint?: string;
  /** Properties of CSS that are the cause. */
  properties?: string[];
}

/** Something that can be pressed to see more of a page. */
export interface Control {
  ref: number;
  /** Finds it again after the page was loaded anew. */
  path: string;
  name: string;
  /** Controls that look the same and have the same name. In a list only the first of them is pressed. */
  key: string;
  /** Controls that look the same, such as the heads of columns. Only some of them are pressed. */
  group: string;
  /** Outside of the page itself, such as in the navigation. It is pressed on one page only. */
  around: boolean;
  /** In a row of a list, which is one of many of its kind. */
  inRow: boolean;
  kind: "layer" | "tab" | "fold" | "sort" | "button" | "row";
  /** Which one of those with this name on the page, counted from one. Only given when it is not the first. */
  number?: number;
  /** It is an option of a choice, and no control of its own. */
  option?: Option;
}

export interface Seen {
  url: string;
  /** The surfaces that lie over the page. */
  layers: string[];
  words: string;
  /** What the page itself says, without the menu around it. Empty when nothing says which part that is. */
  main: string;
  title: string;
  /** Addresses that were opened in a window of their own, or as a file, since the page was loaded. */
  opens: string[];
}

export interface Frame {
  url: string;
  line: number;
  column: number;
}

/** Text on a picture or a gradient, whose ground has to be taken from a picture of the page. */
export interface Unknown {
  ref: number;
  least: number;
  /** Red, green, blue and how much covers what is below. */
  ink: number[];
}

/** The room that a page gives to its words and fields. */
export interface Room {
  /** From the leftmost to the rightmost of them. */
  across: number;
  /** How wide each of them is, by the number under which the page keeps it. */
  things: Record<number, number>;
}

export interface Tools {
  geometry: (options: { phone: boolean; mainAction?: string | undefined }) => Measured[];
  contrast: (options: {
    /** Only what is below this element. */
    within?: number | undefined;
    state: "rest" | "hover" | "focus";
    /** Names of values that text can be written in. */
    values: string[];
  }) => { found: Measured[]; unknown: Unknown[] };
  marks: () => Measured[];
  room: () => Room;
  /** The part of the page that holds these in a narrow place. */
  squeezed: (refs: number[], measured: string) => Measured[];
  controls: () => Control[];
  /** Notes what can be seen before the first press. It is called before each, and only the first counts. */
  remember: () => void;
  /** The part of the page in which fields stand that were not there before the first press. For what runs in the page. */
  opened: () => Element | undefined;
  /** One control or row of every kind, on every ground that it stands on, that a pointer can reach. */
  hoverable: () => { ref: number; key: string }[];
  /** Where the pointer has to go for it. It is brought into the window first. */
  aim: (ref: number) => { x: number; y: number } | null;
  /** Everything that can have the focus. What has the same key looks the same and stands on the same ground. */
  focusable: () => { ref: number; key: string }[];
  /** Puts the focus on it and says where it is. */
  focus: (ref: number) => {
    box: { x: number; y: number; width: number; height: number };
    visible: boolean;
  } | null;
  blur: () => void;
  /** Scrolls the page and everything in it to its beginning. */
  top: () => void;
  covered: () => Measured[];
  seen: () => Seen;
  find: (path: string) => number;
  /** Where it is. With `scroll` it is brought into the window first. */
  box: (
    ref: number,
    scroll?: boolean,
  ) => { x: number; y: number; width: number; height: number } | null;
  where: (
    ref: number,
    properties: string[],
  ) => {
    frames: Frame[][];
    rule?: { selector: string; file?: string };
    classes: string[];
    words: string;
  };
  shifts: () => Measured[];
  /** Ends every animation that ends by itself, and says whether there was one. */
  still: () => boolean;
  links: () => string[];
  describe: (ref: number, rule: string, measured: string, required: string) => Measured;
  /** Where its first line stands when nothing lies over it. Scrolls to it when it is outside of the window. */
  spot: (ref: number) => { x: number; y: number; width: number; height: number } | null;
  hide: (ref: number, hidden: boolean) => void;
  /** Gives the rows long names, and the page as well when it is that of an object. */
  lengthen: (isObject: boolean) => number;
  kind: (recipes: Record<string, string>) => string;
}

declare global {
  interface Window {
    __livery?: Tools;
    __liveryOpens?: string[];
    __liveryShifts?: { value: number; node: Element | null; by: number; came: Element | null }[];
  }
}

/**
 * Writes down which addresses a script opens in a window of its own, or as a file. A button can lead somewhere as much
 * as a link does. What belongs to another server is not opened, because nobody looks at it here.
 */
export function windows() {
  const opens: string[] = [];
  window.__liveryOpens = opens;
  const isElsewhere = (address: string) => {
    const { protocol, origin, href } = new URL(address, location.href);
    if (!protocol.startsWith("http")) return false;
    opens.push(href);
    return origin !== location.origin;
  };
  const open = window.open.bind(window);
  window.open = (address, ...rest) =>
    address && isElsewhere(String(address)) ? null : open(address, ...rest);
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    const isOwn = this.hasAttribute("download") || this.target === "_blank";
    if (!(isOwn && isElsewhere(this.href))) click.call(this);
  };
}

/** Listens from the start for parts of the page that move by themselves. */
export function listen() {
  window.__liveryShifts = [];
  // The browser takes it for an input that a phone is imitated, so what somebody does is counted here. What moves
  // within half a second after that is the answer to it. A slow machine can need longer for the first picture of the
  // answer, so the half second begins when that picture was drawn.
  const answers: { from: number; to: number }[] = [];
  const answer = () => {
    const one = { from: performance.now(), to: Number.POSITIVE_INFINITY };
    answers.push(one);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        one.to = performance.now() + 500;
      }),
    );
  };
  for (const name of ["pointerdown", "click", "keydown", "input"])
    window.addEventListener(name, answer, { capture: true });
  /** A font that the document asks for in advance has just come. A project cannot do more about it. */
  const isOfFont = (time: number) => {
    const early = [...document.querySelectorAll<HTMLLinkElement>("link[rel~=preload][as=font]")];
    return early.some(({ href }) =>
      (performance.getEntriesByName(href) as PerformanceResourceTiming[]).some(
        (one) => time >= one.responseEnd && time - one.responseEnd < 200,
      ),
    );
  };
  /** In which picture each part of the page was drawn first. What is there since the beginning is in none of them. */
  const drawnAt = new WeakMap<Node, Picture>();
  let fresh: Node[] = [];
  /** What came last, with its first picture. */
  let late: { picture: Picture; nodes: Node[] }[] = [];
  /** A picture, from its beginning to that of the next one. A slow machine takes long to draw one. */
  interface Picture {
    at: number;
    until: number;
  }
  new MutationObserver((changes) => {
    if (fresh.length === 0)
      requestAnimationFrame((at) => {
        const picture = { at, until: Number.POSITIVE_INFINITY };
        requestAnimationFrame((next) => {
          picture.until = next;
        });
        for (const one of fresh) drawnAt.set(one, picture);
        late = [...late.slice(-20), { picture, nodes: fresh }];
        fresh = [];
      });
    for (const { addedNodes } of changes) fresh.push(...addedNodes);
  }).observe(document, { childList: true, subtree: true });
  /** Two pictures that follow each other this fast are one for whoever looks at them. */
  const oneLook = 8;
  const isIn = ({ at, until }: Picture, time: number) =>
    time > at - oneLook && time < Math.max(until, at + oneLook);
  const isNew = (one: Node, time: number) => {
    const picture = drawnAt.get(one);
    return picture !== undefined && isIn(picture, time);
  };
  /**
   * A box without a ground is not seen, only what stands in it. When all of that came in the same picture, the box
   * has moved and nothing that anybody could see.
   */
  const wasSeen = (one: Node, time: number): boolean => {
    if (isNew(one, time)) return false;
    if (one instanceof Text) return Boolean(one.nodeValue?.trim());
    if (!(one instanceof Element) || one.matches("script, style, template")) return false;
    if (!one.checkVisibility()) return false;
    const { backgroundColor, backgroundImage, borderTopWidth, borderLeftWidth, boxShadow } =
      getComputedStyle(one);
    const hasGround =
      !/^(transparent|rgba\(.*, 0\))$/.test(backgroundColor) ||
      backgroundImage !== "none" ||
      boxShadow !== "none" ||
      [borderTopWidth, borderLeftWidth].some((width) => Number.parseFloat(width) > 0);
    if (hasGround || one.matches("img, svg, canvas, video, input, select, textarea")) return true;
    return [...one.childNodes].some((child) => wasSeen(child, time));
  };
  /**
   * The places at which each icon stood in the last pictures, in the window. When the box of an `svg` is made anew
   * between two pictures, the browser gives the corner of the window, or of what it scrolls in, as the place that it
   * has moved from. A style that measures a table makes all boxes in it anew, and the icons stand where they stood.
   */
  const stood = new WeakMap<Element, DOMRect[]>();
  const remember = () => {
    for (const icon of document.getElementsByTagName("svg")) {
      const now = icon.getBoundingClientRect();
      if (now.width === 0) continue;
      const places = stood.get(icon) ?? [];
      const last = places.at(-1);
      if (last?.x === now.x && last.y === now.y) continue;
      stood.set(icon, [...places.slice(-60), now]);
    }
    requestAnimationFrame(remember);
  };
  requestAnimationFrame(remember);
  /** Whether it stood there, as far as it is known. The browser gives only the part that is in sight. */
  const hasStood = (one: Node | null, { left, right, top, bottom }: DOMRect) => {
    const places = one instanceof Element ? stood.get(one) : undefined;
    return (
      !places ||
      places.some(
        (was) => was.left < right && was.right > left && was.top < bottom && was.bottom > top,
      )
    );
  };
  /** The largest part above or beside it that came in the same picture and has pushed it away. */
  const pusherOf = (moved: Element, time: number): Element | null => {
    const box = moved.getBoundingClientRect();
    const sizeOf = (one: Element) => {
      const { width, height } = one.getBoundingClientRect();
      return width * height;
    };
    const all = late
      .filter(({ picture }) => isIn(picture, time))
      .flatMap(({ nodes }) => nodes)
      .map((one) => (one instanceof Element ? one : one.parentElement))
      .filter((one): one is Element => one?.isConnected === true && !one.contains(moved))
      .filter((one) => {
        const { top, left, width, height } = one.getBoundingClientRect();
        return width * height > 0 && !moved.contains(one) && (top < box.top || left < box.left);
      });
    return all.sort((one, other) => sizeOf(other) - sizeOf(one))[0] ?? null;
  };
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & {
        value: number;
        sources?: { node: Node | null; previousRect: DOMRect; currentRect: DOMRect }[];
      })[]) {
        if (answers.some(({ from, to }) => entry.startTime >= from && entry.startTime < to))
          continue;
        if (isOfFont(entry.startTime)) continue;
        // Something that was not there before has not moved.
        const moved = (entry.sources ?? []).filter(
          ({ node, previousRect, currentRect }) =>
            previousRect.width > 0 &&
            currentRect.width > 0 &&
            hasStood(node, previousRect) &&
            (!node?.isConnected || wasSeen(node, entry.startTime)),
        );
        const far = (one: (typeof moved)[number]) =>
          Math.abs(one.currentRect.top - one.previousRect.top) +
          Math.abs(one.currentRect.left - one.previousRect.left);
        const [most] = moved.sort((one, other) => far(other) - far(one));
        if (!most) continue;
        const node = most.node instanceof Element ? most.node : (most.node?.parentElement ?? null);
        window.__liveryShifts?.push({
          value: entry.value,
          node,
          by: Math.round(far(most)),
          came: node && pusherOf(node, entry.startTime),
        });
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch {
    // This browser does not tell it.
  }
}

export function install() {
  if (window.__livery) return;
  const refs: Element[] = [];
  const numbers = new WeakMap<Element, number>();
  const refOf = (one: Element) => {
    const known = numbers.get(one);
    if (known !== undefined) return known;
    refs.push(one);
    numbers.set(one, refs.length - 1);
    return refs.length - 1;
  };
  const elementAt = (ref: number) => refs[ref] as HTMLElement | undefined;

  const isShown = (one: Element) =>
    one.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const trim = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();
  const cutTo = (text: string, most = 40) =>
    text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text;

  /** Class names, without those that a tool has made up for one build. */
  const classesOf = (one: Element) =>
    [...one.classList].filter((name) => !/^(css|sc|jss)-|^_|__[\w-]{5,}$/.test(name));
  const short = (one: Element) => {
    const [first, second] = classesOf(one);
    const kind = one.getAttribute("data-kind") ?? one.getAttribute("data-tone");
    return `${one.tagName.toLowerCase()}${first ? `.${first}` : ""}${second && !first?.includes("-") ? `.${second}` : ""}${kind ? `[${kind}]` : ""}`;
  };
  const keyOf = (one: Element) => {
    const parts: string[] = [];
    let classed = 0;
    for (
      let up: Element | null = one;
      up && up !== document.body && classed < 2;
      up = up.parentElement
    ) {
      parts.unshift(short(up));
      if (up.classList.length > 0) classed++;
      if (parts.length > 4) break;
    }
    return parts.join(" > ");
  };
  const nameOf = (one: Element): string => {
    const by = one.getAttribute("aria-labelledby");
    const labels = (one as HTMLInputElement).labels;
    return trim(
      by
        ?.split(" ")
        .map((id) => document.getElementById(id)?.textContent ?? "")
        .join(" ") ||
        one.getAttribute("aria-label") ||
        (labels?.length ? labels[0]?.textContent : "") ||
        (one.matches("input, select, textarea")
          ? one.getAttribute("placeholder") || one.getAttribute("name")
          : one.textContent) ||
        one.getAttribute("title") ||
        one.querySelector("title")?.textContent ||
        one.querySelector("img[alt]")?.getAttribute("alt") ||
        "",
    );
  };
  const elementOf = (one: Element) => {
    const words = cutTo(nameOf(one));
    return `${short(one)}${words ? ` "${words}"` : ""}`;
  };
  const note = (
    rule: string,
    one: Element,
    measured: string,
    required: string,
    more: Partial<Pick<Measured, "key" | "hint" | "properties">> = {},
  ): Measured => ({
    rule,
    key: `${rule} ${keyOf(one)}`,
    ref: refOf(one),
    element: elementOf(one),
    measured,
    required,
    ...more,
  });

  // ---------------------------------------------------------------- colours

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  const colours = new Map<string, number[]>();
  /** Red, green, blue and how much covers what is below, from 0 to 1. The browser knows every way to write a colour. */
  const colourOf = (written: string): number[] => {
    const known = colours.get(written);
    if (known) return known;
    let found = [0, 0, 0, 0];
    if (pen) {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = "#000";
      pen.fillStyle = written;
      pen.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = pen.getImageData(0, 0, 1, 1).data;
      found = [r, g, b, a / 255];
    }
    colours.set(written, found);
    return found;
  };
  const over = (top: number[], below: number[]) => {
    const share = top[3] ?? 1;
    return [0, 1, 2].map((at) => (top[at] ?? 0) * share + (below[at] ?? 0) * (1 - share)).concat(1);
  };
  const lightOf = ([r = 0, g = 0, b = 0]: number[]) => {
    const line = (part: number) =>
      part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4;
    return 0.2126 * line(r) + 0.7152 * line(g) + 0.0722 * line(b);
  };
  const ratioOf = (one: number[], other: number[]) => {
    const [high = 0, low = 0] = [lightOf(one), lightOf(other)].sort((a, b) => b - a);
    return (high + 0.05) / (low + 0.05);
  };
  const hex = (colour: number[]) =>
    `#${colour
      .slice(0, 3)
      .map((part) => Math.round(part).toString(16).padStart(2, "0"))
      .join("")}`;
  /** What the window shows where nothing is painted. */
  const ground = () => {
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    const scheme = getComputedStyle(document.documentElement).colorScheme;
    return isDark && scheme.includes("dark") ? [18, 18, 18, 1] : [255, 255, 255, 1];
  };
  /** How much of it is seen, with every part that it is in. */
  const opacityOf = (one: Element) => {
    let share = 1;
    for (let up: Element | null = one; up; up = up.parentElement)
      share *= Number(getComputedStyle(up).opacity);
    return share;
  };
  /** The ground behind an element at a point, from the surfaces that lie there. `null` when a picture or a gradient is among them. */
  const behind = (one: Element, x: number, y: number): number[] | null => {
    const inWindow = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight;
    const stack = inWindow ? document.elementsFromPoint(x, y) : [];
    const at = stack.indexOf(one);
    // What takes no pointer is not in the stack. Then its own parents are the surfaces.
    const parents: Element[] = [];
    for (let up: Element | null = one; up; up = up.parentElement) parents.push(up);
    const layers = at >= 0 ? stack.slice(at) : parents;
    const found: number[][] = [];
    for (const layer of layers) {
      const style = getComputedStyle(layer);
      // A picture without a size waits for the pointer, and is not there yet.
      const isThere = style.backgroundSize
        .split(",")
        .some((size) => !/(^|\s)0(px|%)?(\s|$)/.test(size));
      if (style.backgroundImage !== "none" && isThere && layer.getBoundingClientRect().width > 1) {
        // A gradient from a colour to the same one is written so that it can grow. It is that colour.
        const [, from, to] =
          /^linear-gradient\((\w+\([^()]*\)), (\w+\([^()]*\))\)$/.exec(style.backgroundImage) ?? [];
        if (!from || from !== to || style.backgroundSize !== "100% 100%") return null;
        const colour = colourOf(from);
        found.push([...colour.slice(0, 3), (colour[3] ?? 1) * Number(style.opacity)]);
        if ((found.at(-1)?.[3] ?? 0) > 0.995) break;
      }
      const colour = colourOf(style.backgroundColor);
      if ((colour[3] ?? 0) === 0) continue;
      found.push([...colour.slice(0, 3), (colour[3] ?? 1) * Number(style.opacity)]);
      if ((found.at(-1)?.[3] ?? 0) > 0.995) break;
    }
    return found.reverse().reduce((below, layer) => over(layer, below), ground());
  };

  /** The boxes of the words that stand directly in an element. */
  const linesOf = (one: Element) => {
    const own = [...one.childNodes].filter(
      (node) => node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim(),
    );
    if (own.length === 0) return [];
    return own.flatMap((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return [...range.getClientRects()].filter((box) => box.width > 0 && box.height > 0);
    });
  };
  const isOff = (one: Element) =>
    Boolean(one.closest(":disabled, [aria-disabled=true], [data-disabled], [inert]"));

  const contrast: Tools["contrast"] = ({ within, state, values }) => {
    const from = within === undefined ? document.body : elementAt(within);
    const found: Measured[] = [];
    const unknown: Unknown[] = [];
    if (!from) return { found, unknown };
    const suffix = state === "rest" ? "" : `-${state}`;
    const tried = new Set<string>();
    for (const one of [from, ...from.querySelectorAll("*")]) {
      if (one.closest("script, style, [aria-hidden=true], noscript") || !isShown(one) || isOff(one))
        continue;
      const style = getComputedStyle(one);
      const isField = one.matches(
        "input:not([type=checkbox], [type=radio], [type=range]), textarea",
      );
      const field = one as HTMLInputElement;
      const isWaiting = isField && !field.value && Boolean(field.placeholder);
      const boxes = isField ? [one.getBoundingClientRect()] : linesOf(one);
      const box = boxes[0];
      if (!box || (isField && !field.value && !field.placeholder)) continue;
      if (one.closest("svg")) continue;
      // Words that are only there for a screen reader.
      const outer = one.getBoundingClientRect();
      if (outer.width <= 2 || outer.height <= 2 || style.clipPath === "inset(50%)") continue;
      const written = isWaiting ? getComputedStyle(one, "::placeholder").color : style.color;
      const size = Number.parseFloat(style.fontSize);
      const isLarge = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      const least = isLarge ? 3 : 4.5;
      const [x, y] = [box.x + Math.min(box.width / 2, 40), box.y + box.height / 2];
      const back = behind(one, x, y);
      const ink = colourOf(written);
      const share = (ink[3] ?? 1) * opacityOf(one);
      if (share < 0.05) continue;
      const same = `${keyOf(one)} ${written} ${back && hex(back)} ${least}`;
      if (tried.has(same)) continue;
      tried.add(same);
      if (!back) {
        unknown.push({ ref: refOf(one), least, ink: [...ink.slice(0, 3), share] });
        continue;
      }
      const front = over([...ink.slice(0, 3), share], back);
      const ratio = ratioOf(front, back);
      if (ratio >= least - 0.005) continue;
      // The faintest value of the style that would do here.
      const better = values
        .map((name) => ({ name, colour: colourOf(resolved(name)) }))
        .map(({ name, colour }) => ({ name, ratio: ratioOf(over(colour, back), back) }))
        .filter((value) => value.ratio >= least)
        .sort((a, b) => a.ratio - b.ratio)[0];
      found.push(
        note(
          `contrast${suffix}`,
          one,
          `${ratio.toFixed(2)}:1, ${hex(front)} on ${hex(back)}${isWaiting ? ", the placeholder" : ""}`,
          `${least}:1`,
          {
            properties: ["color", "opacity", "background-color", "background"],
            ...(better && {
              hint: `var(${better.name}) has ${better.ratio.toFixed(1)}:1 on this ground`,
            }),
          },
        ),
      );
    }
    return { found, unknown };
  };
  const probe = document.createElement("i");
  const resolvedValues = new Map<string, string>();
  function resolved(name: string) {
    const mode = `${name} ${matchMedia("(prefers-color-scheme: dark)").matches}`;
    const known = resolvedValues.get(mode);
    if (known) return known;
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    resolvedValues.set(mode, colour);
    return colour;
  }

  // ---------------------------------------------------------------- places and sizes

  interface Words {
    one: HTMLElement;
    lines: DOMRect[];
    words: string;
  }

  /** Whether it stays in the window while the page is scrolled. */
  const staysOf = (one: Element | null) => {
    for (let up = one; up && up !== document.body; up = up.parentElement)
      if (/fixed|sticky/.test(getComputedStyle(up).position)) return up;
    return null;
  };

  /**
   * What lies at a point, from the front to the back. Below the window nothing can be asked, so the page is
   * scrolled there and back again before anything is drawn.
   */
  const stackAt = (x: number, y: number): Element[] => {
    if (x < 0 || x >= innerWidth) return [];
    if (y >= 0 && y < innerHeight) return document.elementsFromPoint(x, y);
    const from = scrollY;
    scrollTo({ left: scrollX, top: from + y - innerHeight / 2, behavior: "instant" });
    const at = y - (scrollY - from);
    const stack = at >= 0 && at < innerHeight ? document.elementsFromPoint(x, at) : [];
    scrollTo({ left: scrollX, top: from, behavior: "instant" });
    return stack;
  };

  /**
   * The painted part beside a text under which the text goes on, because it is longer than its own place. A menu,
   * a bar or a sheet lies over a text that is still inside of its place, and that is meant.
   */
  const planeOver = (
    one: Element,
    lines: DOMRect[],
    own: { left: number; top: number; right: number; bottom: number },
  ) => {
    for (const line of lines) {
      const [x, y] = [line.left + line.width / 2, line.top + line.height / 2];
      const ends = [
        { x: line.right - 1.5, y },
        { x: line.left + 1.5, y },
        { x, y: line.bottom - 1.5 },
        { x, y: line.top + 1.5 },
      ];
      for (const end of ends) {
        const isBeside = end.x > own.right + 0.5 || end.x < own.left - 0.5;
        if (!isBeside && end.y <= own.bottom + 0.5 && end.y >= own.top - 0.5) continue;
        const stack = stackAt(end.x, end.y);
        const mine = stack.findIndex((layer) => layer.contains(one));
        const by = stack
          .slice(0, Math.max(mine, 0))
          .find(
            (layer) =>
              !one.contains(layer) &&
              isShown(layer) &&
              (isPainted(layer) || layer.matches("img, video, canvas")),
          );
        if (!by || layerOf(by) !== layerOf(one) || staysOf(by) !== staysOf(one)) continue;
        // The part of the page that holds the words and not what covers them. The words have to have left it.
        let place = one;
        while (place.parentElement && !place.parentElement.contains(by))
          place = place.parentElement;
        const [held, box] = [place.getBoundingClientRect(), by.getBoundingClientRect()];
        const isInside =
          end.x <= held.right && end.x >= held.left && end.y <= held.bottom && end.y >= held.top;
        if (isInside) continue;
        const covered = isBeside
          ? Math.min(line.right, box.right) - Math.max(line.left, box.left)
          : Math.min(line.bottom, box.bottom) - Math.max(line.top, box.top);
        // Two pixels are the room that a font leaves beside a letter, and no letter is lost in them.
        if (covered > 2)
          return isBeside
            ? { by, side: "width", covered, of: line.width }
            : { by, side: "height", covered, of: line.height };
      }
    }
    return undefined;
  };

  /** The words that are seen, with the boxes of their letters, and those that are cut off without a sign. */
  const wordsOnPage = () => {
    const seen: Words[] = [];
    const cut: Measured[] = [];
    for (const one of document.querySelectorAll<HTMLElement>("body *")) {
      if (one.closest("svg, script, style, noscript, [aria-hidden=true], [inert]")) continue;
      const drawn = linesOf(one);
      if (drawn.length === 0 || !isShown(one)) continue;
      const words = cutTo(trim(one.textContent), 32);
      let [left, top] = [
        Math.min(...drawn.map((box) => box.left)),
        Math.min(...drawn.map((box) => box.top)),
      ];
      let [right, bottom] = [
        Math.max(...drawn.map((box) => box.right)),
        Math.max(...drawn.map((box) => box.bottom)),
      ];
      const [wide, high] = [right - left, bottom - top];
      // The box of a line has room over and under its letters, and large type shares that room.
      const letters = Number.parseFloat(getComputedStyle(one).fontSize) * 0.72;
      const room = Math.max(0, ((drawn[0]?.height ?? 0) - letters) / 2);
      top += room;
      bottom -= room;
      let hidden: { by: HTMLElement; side: "width" | "height"; shown: number } | undefined;
      // The room that all the boxes around the words have in common. What is outside of it has left its place.
      const own = { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
      for (let up: HTMLElement | null = one; up; up = up.parentElement) {
        const style = getComputedStyle(up);
        if (up === document.body || up === document.documentElement) continue;
        const box = up.getBoundingClientRect();
        if (style.display !== "contents") {
          [own.left, own.top] = [Math.max(own.left, box.left), Math.max(own.top, box.top)];
          own.right = Math.min(own.right, box.right);
          own.bottom = Math.min(own.bottom, box.bottom);
        }
        if (style.overflow === "visible" && style.clipPath === "none") continue;
        const isTold =
          style.textOverflow === "ellipsis" || !["none", ""].includes(style.webkitLineClamp ?? "");
        // An inset of nothing cuts at the edge of the box, as an opening that has come to its end leaves it.
        const isInset = /^inset\((0(px|%)?\s*)+\)$/.test(style.clipPath);
        const hides = (way: string) =>
          way === "hidden" || way === "clip" || (isInset && !/auto|scroll/.test(way));
        const isUnseen =
          box.width <= 2 || box.height <= 2 || (style.clipPath !== "none" && !isInset);
        // What fades out at its edge says that it goes on.
        const isFaded = style.maskImage !== "none" && style.maskImage !== "";
        if (!isUnseen && !isTold && !isFaded && right - left > 0 && !hidden) {
          if (hides(style.overflowX) && (right > box.right + 2 || left < box.left - 2))
            hidden = {
              by: up,
              side: "width",
              shown: Math.min(right, box.right) - Math.max(left, box.left),
            };
          else if (hides(style.overflowY) && (bottom > box.bottom + 2 || top < box.top - 2))
            hidden = {
              by: up,
              side: "height",
              shown: Math.min(bottom, box.bottom) - Math.max(top, box.top),
            };
        }
        [left, top] = [Math.max(left, box.left), Math.max(top, box.top)];
        [right, bottom] = [Math.min(right, box.right), Math.min(bottom, box.bottom)];
      }
      if (right - left < 4 || bottom - top < 4) continue;
      if (hidden)
        cut.push(
          note(
            "truncated",
            one,
            `${Math.round(hidden.shown)} of ${Math.round(hidden.side === "width" ? wide : high)}px of its ${hidden.side} are seen, and nothing says that there is more. ${short(hidden.by)} cuts it off`,
            "All of it, or a sign such as an ellipsis",
            { properties: ["overflow", "white-space", "width", "height", "max-height"] },
          ),
        );
      // A sentence that runs on in the next line lies on nothing that stands beside its first line.
      const lines = drawn.flatMap((line) => {
        const [x, y] = [Math.max(left, line.left), Math.max(top, line.top + room)];
        const width = Math.min(right, line.right) - x;
        const height = Math.min(bottom, line.bottom - room) - y;
        return width > 0 && height > 0 ? [new DOMRect(x, y, width, height)] : [];
      });
      const under = hidden ? undefined : planeOver(one, lines, own);
      if (under)
        cut.push(
          note(
            "truncated",
            one,
            `${Math.round(under.covered)} of ${Math.round(under.of)}px of its ${under.side} lie under ${short(under.by)}, which stands beside it`,
            "All of it, or a sign such as an ellipsis",
            {
              properties: ["white-space", "width", "min-width", "height", "grid-template-columns"],
            },
          ),
        );
      if (!staysOf(one)) seen.push({ one, lines, words });
    }
    return { seen, cut };
  };

  const isPainted = (one: Element) => {
    const { backgroundColor, backgroundImage, backgroundSize } = getComputedStyle(one);
    // A ground that only comes under the pointer has the size of nothing until then.
    const isThere = backgroundSize
      .split(",")
      .some((size) => !/(^| )0(px|%)?( |$)/.test(size.trim()));
    return (backgroundImage !== "none" && isThere) || (colourOf(backgroundColor)[3] ?? 0) > 0.8;
  };
  /** A surface of its own that lies over the page and does not hold the other one. */
  const surfaceOver = (one: Element, other: Element) => {
    let painted = false;
    for (let up: Element | null = one; up && !up.contains(other); up = up.parentElement) {
      painted ||= isPainted(up);
      if (painted && getComputedStyle(up).position !== "static") return true;
    }
    return false;
  };

  /**
   * A menu lies over the page on purpose: a surface is between its words and those under it. With `own` the
   * thing in front has to lie on such a surface itself, because a button has a ground of its own.
   */
  const isCovered = (one: Element, other: Element, x: number, y: number, own = true) => {
    const stack = stackAt(x, y);
    // Beside the window nothing can be asked. The surfaces around the two tell it.
    if (stack.length === 0)
      return own
        ? surfaceOver(one, other) || surfaceOver(other, one)
        : surfaceOver(one.parentElement ?? one, other) ||
            surfaceOver(other.parentElement ?? other, one);
    const [a, b] = [stack.indexOf(one), stack.indexOf(other)];
    if (a < 0 && b < 0) return true;
    // Only the one in front is hit when the other one does not take the pointer.
    const front = b < 0 || (a >= 0 && a < b) ? one : other;
    const back = front === one ? other : one;
    return stack
      .slice(stack.indexOf(front))
      .some(
        (layer) => !layer.contains(back) && (own || !front.contains(layer)) && isPainted(layer),
      );
  };

  /** The part of a box that is seen inside of everything that scrolls or cuts. */
  const seenOf = (one: Element, own = one.getBoundingClientRect()): DOMRect | undefined => {
    let { left, top, right, bottom } = own;
    for (let up = one.parentElement; up && up !== document.body; up = up.parentElement) {
      if (up === document.documentElement) break;
      const { overflowX, overflowY } = getComputedStyle(up);
      if (overflowX === "visible" && overflowY === "visible") continue;
      const box = up.getBoundingClientRect();
      [left, top] = [Math.max(left, box.left), Math.max(top, box.top)];
      [right, bottom] = [Math.min(right, box.right), Math.min(bottom, box.bottom)];
    }
    return right > left && bottom > top
      ? new DOMRect(left, top, right - left, bottom - top)
      : undefined;
  };
  /** What it scrolls in. Two things that scroll in different boxes do not keep their distance. */
  const scrollerOf = (one: Element) => {
    for (let up = one.parentElement; up && up !== document.body; up = up.parentElement)
      if (
        /auto|scroll/.test(getComputedStyle(up).overflowY) &&
        up.scrollHeight > up.clientHeight + 1
      )
        return up;
    return null;
  };

  const pressable =
    "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=checkbox], [role=switch], [role=radio], [role=tab], [role=menuitem], [role=option], [role=combobox], [role=slider]";
  const layerOf = (one: Element) =>
    one.closest(
      "[role=menu], [role=listbox], [role=dialog], [role=alertdialog], dialog, [popover], [data-side]",
    );

  const overlaps = (seen: Words[]): Measured[] => {
    const found: Measured[] = [];
    const sorted = seen
      .filter((one) => one.lines.length > 0)
      .map((one) => ({
        ...one,
        top: Math.min(...one.lines.map((line) => line.top)),
        bottom: Math.max(...one.lines.map((line) => line.bottom)),
      }))
      .sort((one, other) => one.top - other.top);
    sorted.forEach((one, index) => {
      for (const other of sorted.slice(index + 1)) {
        if (other.top >= one.bottom) break;
        if (one.one.contains(other.one) || other.one.contains(one.one)) continue;
        const area = one.lines.flatMap((line) =>
          other.lines.flatMap((under) => {
            const [x, y] = [Math.max(line.left, under.left), Math.max(line.top, under.top)];
            const wide = Math.min(line.right, under.right) - x;
            const high = Math.min(line.bottom, under.bottom) - y;
            return wide > 4 && high > 2 ? [{ x, y, wide, high }] : [];
          }),
        )[0];
        if (!area) continue;
        const { x, y, wide, high } = area;
        if (isCovered(one.one, other.one, x + wide / 2, y + high / 2)) continue;
        found.push(
          note(
            "overlap",
            other.one,
            `It lies on "${one.words}" by ${Math.round(wide)} by ${Math.round(high)}px`,
            "No words on other words",
            { properties: ["position", "margin", "top", "left", "height", "width"] },
          ),
        );
      }
    });
    // Two things to press can lie on each other where no words do, such as two signs.
    const pressed = [...document.querySelectorAll<HTMLElement>("a[href], button, [role=button]")]
      .filter((one) => isShown(one) && !one.closest("[inert]"))
      .flatMap((one) => {
        const [layer, stays] = [layerOf(one), staysOf(one)];
        // A link that runs on in the next line has a box in each of the two.
        return [...one.getClientRects()].flatMap((own) => {
          const box = seenOf(one, own);
          return box ? [{ one, layer, stays, box }] : [];
        });
      })
      .filter(({ box }) => box.width > 4 && box.height > 4)
      .sort((one, other) => one.box.top - other.box.top);
    pressed.forEach((first, index) => {
      for (const other of pressed.slice(index + 1)) {
        const [a, b] = [first.box, other.box];
        if (b.top >= a.bottom) break;
        if (first.layer !== other.layer || first.stays !== other.stays) continue;
        if (first.one.contains(other.one) || other.one.contains(first.one)) continue;
        const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        // The place to press may be larger than the thing, so the edges of two may meet.
        if (wide <= 4 || high <= 4) continue;
        if (wide * high <= 0.2 * Math.min(a.width * a.height, b.width * b.height)) continue;
        const [x, y] = [Math.max(a.left, b.left) + wide / 2, Math.max(a.top, b.top) + high / 2];
        if (!isCovered(first.one, other.one, x, y, false))
          found.push(
            note(
              "overlap",
              other.one,
              `It lies on ${elementOf(first.one)} by ${Math.round(wide)} by ${Math.round(high)}px`,
              "Nothing that is pressed lies on another",
              { properties: ["position", "margin", "top", "left"] },
            ),
          );
      }
    });
    return found;
  };

  /** A box can end within the last pixel of the window, and the browser counts whole pixels. More than one is seen. */
  const overflow = (): Measured[] => {
    const wide = document.documentElement.scrollWidth - innerWidth;
    const clips = (one: Element | null) => {
      for (
        let up = one;
        up && up !== document.body && up !== document.documentElement;
        up = up.parentElement
      )
        if (/auto|scroll|hidden|clip/.test(getComputedStyle(up).overflowX)) return true;
      return false;
    };
    const isPast = (one: HTMLElement) => {
      const box = one.getBoundingClientRect();
      return (
        box.width > 0 &&
        box.right > innerWidth + 1 &&
        isShown(one) &&
        !clips(one.parentElement) &&
        getComputedStyle(one).position !== "fixed"
      );
    };
    const past = [...document.querySelectorAll<HTMLElement>("body *")].filter(isPast);
    // The innermost one is the cause, and those around it only follow it.
    const cause = past.filter(
      (one) => ![...one.children].some((child) => past.includes(child as HTMLElement)),
    )[0];
    if (wide <= 1 && !cause) return [];
    const one = cause ?? document.body;
    const by = Math.round(Math.max(wide, one.getBoundingClientRect().right - innerWidth));
    // A mark or a button keeps its words in one line, and a whole sentence was put into it.
    let line = one;
    while (line.parentElement && past.includes(line.parentElement)) {
      const { whiteSpace, display } = getComputedStyle(line.parentElement);
      if (whiteSpace !== "nowrap" || !/^inline|flex/.test(display)) break;
      line = line.parentElement;
    }
    const isLine =
      getComputedStyle(one).whiteSpace === "nowrap" && trim(one.textContent).length > 20;
    const why = isLine ? `, because ${short(line)} keeps its words in one line` : "";
    return [
      note(
        "overflow",
        one,
        `It goes ${by}px past the window${why}${wide > 1 ? ", and the page scrolls sideways" : ", where nobody can scroll to it"}`,
        "Nothing goes past the window",
        { properties: ["width", "min-width", "white-space", "grid-template-columns"] },
      ),
    ];
  };

  const fields =
    "input:not([type=hidden], [type=checkbox], [type=radio], [type=range]), select, textarea, [role=combobox]";
  const mainOf = () => document.querySelector<HTMLElement>("main, [role=main]") ?? document.body;

  const room: Tools["room"] = () => {
    const main = mainOf();
    const things = new Set<Element>();
    for (const one of main.querySelectorAll("*")) {
      if (one.closest("svg, script, style, noscript, [aria-hidden=true], [inert]")) continue;
      const isField = one.matches(fields);
      if ((!isField && linesOf(one).length === 0) || !isShown(one)) continue;
      let block = one;
      while (
        !isField &&
        block.parentElement &&
        block !== main &&
        getComputedStyle(block).display.startsWith("inline")
      )
        block = block.parentElement;
      if (staysOf(block) === staysOf(main)) things.add(block);
    }
    const boxes = [...things]
      .map((one) => ({ one, box: one.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 2 && box.height > 2);
    return {
      across:
        Math.max(0, ...boxes.map(({ box }) => box.right)) -
        Math.min(innerWidth, ...boxes.map(({ box }) => box.left)),
      things: Object.fromEntries(boxes.map(({ one, box }) => [refOf(one), box.width])),
    };
  };

  const squeezed: Tools["squeezed"] = (refs, measured) => {
    const wide = (one: Element) => one.getBoundingClientRect().width;
    const main = mainOf();
    let [place] = refs
      .flatMap((ref) => elementAt(ref) ?? [])
      .sort((one, other) => wide(other) - wide(one));
    while (
      place?.parentElement &&
      place !== main &&
      wide(place.parentElement) < innerWidth / 2 &&
      main.contains(place.parentElement)
    )
      place = place.parentElement;
    if (!place) return [];
    return [
      note("squeezed", place, measured, "At least the room that it has in a small window", {
        properties: ["grid-column", "grid-template-columns", "width", "max-width", "flex"],
      }),
    ];
  };

  /** Things of one kind that break into rows, with fewer in the last one. */
  const uneven = (): Measured[] =>
    [...document.querySelectorAll<HTMLElement>("body *")].flatMap((one) => {
      const items = [...one.children].filter((child) => isShown(child));
      if (items.length < 4 || items.length > 8 || one.closest("svg, table, nav, [role=menu]"))
        return [];
      if (!/grid|flex/.test(getComputedStyle(one).display)) return [];
      const [first] = items;
      if (!first || items.some((item) => short(item) !== short(first))) return [];
      // Words that go on in the next line, such as tags, are a text and not a row of parts.
      const boxes = items.map((item) => item.getBoundingClientRect());
      if (boxes.some((box) => box.height < 32 || box.width < 48)) return [];
      if (!items.every((item) => /\d/.test(item.textContent ?? ""))) return [];
      const rows = new Map<number, number>();
      for (const box of boxes)
        rows.set(Math.round(box.top), (rows.get(Math.round(box.top)) ?? 0) + 1);
      const counts = [...rows].sort(([a], [b]) => a - b).map(([, count]) => count);
      const [most = 0, last = 0] = [counts[0], counts.at(-1)];
      if (counts.length < 2 || most < 3 || most - last < 2) return [];
      return [
        note(
          "uneven-row",
          one,
          `${items.length} parts stand in rows of ${counts.join(" and ")}`,
          "Rows that are equally long, such as " +
            (items.length % 3 === 0
              ? `${items.length / 3} rows of 3`
              : `rows of ${Math.ceil(items.length / 2)}`),
          { properties: ["grid-template-columns", "flex-wrap", "flex"] },
        ),
      ];
    });

  const targets = (phone: boolean): Measured[] => {
    const all = [...document.querySelectorAll<HTMLElement>(pressable)].filter((one) => {
      const box = one.getBoundingClientRect();
      const style = getComputedStyle(one);
      return (
        isShown(one) &&
        box.width > 1 &&
        box.height > 1 &&
        style.pointerEvents !== "none" &&
        // The line of a slider is pressed as well as its knob.
        !one.matches("input[type=range], [role=slider]") &&
        !isOff(one) &&
        !one.closest("[aria-hidden=true]") &&
        !one.matches("[tabindex='-1']:not([role=option], [role=menuitem], [role=tab])")
      );
    });
    /** What is pressed for it: a label counts for its field, and so does the frame around an input. */
    const areaOf = (one: HTMLElement) => {
      // A frame around a field gives it the focus, and a label presses its box.
      const [box] = [
        one,
        one.closest("label"),
        (one as HTMLInputElement).labels?.[0],
        one.matches("input:not([type=checkbox], [type=radio]), textarea")
          ? one.parentElement
          : null,
      ]
        .flatMap((it) => (it ? [it.getBoundingClientRect()] : []))
        .sort((it, other) => other.width * other.height - it.width * it.height) as [DOMRect];
      // A layer that is laid over it makes the place larger than the thing that is seen.
      const more = ["::before", "::after"].map((part) => {
        const style = getComputedStyle(one, part);
        if (style.content === "none" || style.position !== "absolute") return [0, 0];
        const grow = (a: string, b: string) =>
          Math.max(0, -Number.parseFloat(a) || 0) + Math.max(0, -Number.parseFloat(b) || 0);
        return [grow(style.left, style.right), grow(style.top, style.bottom)];
      });
      return {
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
        width: box.width + Math.max(...more.map(([wide = 0]) => wide)),
        height: box.height + Math.max(...more.map(([, high = 0]) => high)),
      };
    };
    const areas = all.map((one) => ({ one, scroller: scrollerOf(one), ...areaOf(one) }));
    return areas.flatMap(({ one, scroller, x, y, width, height }) => {
      const isInText =
        one.matches("a, [role=link], button") &&
        getComputedStyle(one).display.startsWith("inline") &&
        [...(one.parentElement?.childNodes ?? [])].some(
          (node) => node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim(),
        );
      if (isInText) return [];
      const size = `${Math.round(width)} by ${Math.round(height)}px`;
      const fix = { properties: ["height", "min-height", "width", "padding", "block-size"] };
      if (width < 23.5 || height < 23.5) {
        // Something small may stand alone: then nothing else is hit when one misses it.
        const near = areas.find(
          (other) =>
            other.one !== one &&
            !other.one.contains(one) &&
            !one.contains(other.one) &&
            layerOf(other.one) === layerOf(one) &&
            other.scroller === scroller &&
            staysOf(other.one) === staysOf(one) &&
            Math.hypot(
              Math.max(0, Math.abs(other.x - x) - other.width / 2),
              Math.max(0, Math.abs(other.y - y) - other.height / 2),
            ) < 12,
        );
        if (near)
          return [
            note(
              "target-size",
              one,
              `${size}, and ${elementOf(near.one)} is next to it`,
              "24 by 24px, or as much room around it",
              fix,
            ),
          ];
      }
      const isInRow = one.closest("tr, li, p, dd, h1, small, [role=row], [role=option]");
      if (
        phone &&
        !isInRow &&
        (height < 33.5 || width < 23.5) &&
        one.matches("button, select, input, textarea, [role=button], [role=combobox], [role=tab]")
      )
        return [
          note("target-size", one, `${size} on a touch screen`, "34px high for a finger", fix),
        ];
      return [];
    });
  };

  const names = (): Measured[] =>
    [...document.querySelectorAll<HTMLElement>(pressable)]
      .filter(
        (one) =>
          isShown(one) &&
          !one.closest("[aria-hidden=true]") &&
          !nameOf(one) &&
          !(
            one.matches("input") &&
            one.closest("label, [role=checkbox], [role=switch], [role=radio]")
          ),
      )
      .map((one) => note("nameless", one, "It has no name", "Visible words, or an aria-label"));

  /** What a mouse can press and a keyboard cannot reach. */
  const unreachable = (): Measured[] => {
    const reached = `${pressable}, [tabindex]:not([tabindex='-1']), label, [contenteditable=true]`;
    const handlers = (one: Element) => {
      const key = Object.keys(one).find((name) => name.startsWith("__reactProps$"));
      const props = key
        ? (one as unknown as Record<string, Record<string, unknown>>)[key]
        : undefined;
      return Boolean(props?.onClick) || one.hasAttribute("onclick");
    };
    return [...document.querySelectorAll<HTMLElement>("body *")]
      .filter(
        (one) =>
          handlers(one) &&
          isShown(one) &&
          getComputedStyle(one).cursor === "pointer" &&
          // Inside of a row that is pressed the hand belongs to the row.
          getComputedStyle(one.parentElement ?? document.body).cursor !== "pointer" &&
          !one.closest(reached) &&
          !one.querySelector(reached) &&
          !one.closest("[aria-hidden=true]"),
      )
      .map((one) =>
        note(
          "keyboard",
          one,
          "It can be pressed with a pointer, and the Tab key does not reach it",
          "A button or a link in it or around it",
        ),
      );
  };

  const geometry: Tools["geometry"] = ({ phone, mainAction }) => {
    const { seen, cut } = wordsOnPage();
    const main = mainAction
      ? [...document.querySelectorAll<HTMLElement>(mainAction)].filter(
          (one) => isShown(one) && !one.closest("[role=dialog], [role=alertdialog], dialog"),
        )
      : [];
    return [
      ...overflow(),
      ...cut,
      ...overlaps(seen),
      ...uneven(),
      ...targets(phone),
      ...names(),
      ...unreachable(),
      ...(main.length > 1 && main[1]
        ? [
            note(
              "main-action",
              main[1],
              `${main.length} main actions on one page: ${main.map((one) => `"${cutTo(nameOf(one), 24)}"`).join(", ")}`,
              "At most one",
            ),
          ]
        : []),
    ];
  };

  // ---------------------------------------------------------------- charts

  /** The number of values that a component was given, from what React keeps at the element. */
  const givenTo = (one: Element): number[] => {
    const key = Object.keys(one).find((name) => name.startsWith("__reactFiber$"));
    interface Fiber {
      type: unknown;
      memoizedProps?: Record<string, unknown> | null;
      return?: Fiber | null;
    }
    let fiber = key ? (one as unknown as Record<string, Fiber>)[key] : undefined;
    let components = 0;
    while (fiber && components < 1) {
      if (typeof fiber.type === "function") {
        components++;
        return Object.values(fiber.memoizedProps ?? {})
          .filter((value): value is unknown[] => Array.isArray(value) && value.length > 3)
          .map((value) => value.length);
      }
      fiber = fiber.return ?? undefined;
    }
    return [];
  };

  /** Rows of marks: bars, dots or segments that stand beside each other without words. */
  const rowsOfMarks = () =>
    [...document.querySelectorAll<Element>("body *")].flatMap((one) => {
      if (one.childElementCount < 2 || one.closest("script, style, head")) return [];
      const marks = [...one.children].filter((child) => {
        if (child.textContent?.trim() || child.childElementCount > 1) return false;
        const isDrawn = child instanceof SVGElement ? child.matches("rect, circle, path") : true;
        const box = child.getBoundingClientRect();
        return isDrawn && box.width > 0.5 && box.height > 2 && isShown(child);
      });
      if (marks.length < 2 || marks.length < one.childElementCount * 0.7) return [];
      const boxes = marks.map((mark) => mark.getBoundingClientRect());
      const [first] = boxes;
      if (!first) return [];
      // They stand in a row, or on one line at the bottom of a chart.
      const isRow = boxes.every(
        (box) => Math.abs(box.bottom - first.bottom) < 2 || Math.abs(box.top - first.top) < 2,
      );
      const isColumn = boxes.every((box) => Math.abs(box.left - first.left) < 2);
      return isRow || isColumn ? [{ one, marks, boxes, isRow }] : [];
    });

  const paintOf = (mark: Element) => {
    const style = getComputedStyle(mark);
    const written = mark instanceof SVGElement ? style.fill : style.backgroundColor;
    return {
      colour: written === "none" ? [0, 0, 0, 0] : colourOf(written),
      drawn: style.backgroundImage !== "none" || /url\(/.test(written),
    };
  };

  const marks: Tools["marks"] = () => {
    const found: Measured[] = [];
    for (const { one, marks: all, boxes, isRow } of rowsOfMarks()) {
      // Three and more of the same kind beside it: then it is one mark of a chart, made of parts.
      const isMark =
        [...(one.parentElement?.children ?? [])].filter((it) => it.tagName === one.tagName).length >
          3 && one instanceof SVGElement;
      // How many there should be stands in words that are seen: at the head of the column, over it or under it.
      if (all.length >= 3 && !isMark) {
        const cell = one.closest("td, th");
        const head =
          cell &&
          one.closest("table")?.querySelectorAll("thead th")[
            (cell as HTMLTableCellElement).cellIndex
          ];
        const around = one.closest("figure, section, [role=group], [role=img], [role=figure]");
        const words = [
          head?.textContent,
          around?.querySelector("figcaption, h2, h3, h4, caption")?.textContent,
          one.parentElement?.previousElementSibling?.textContent,
          one.previousElementSibling?.textContent,
          one.nextElementSibling?.textContent,
        ];
        const told = words
          .map((text) =>
            /(?:^|\D)(\d{1,3})\s*(?:hours?|days?|weeks?|months?|years?|bars?|values?|points?|个?小时|天|周|个?星期|个?月|年|次)(?![a-z])/i.exec(
              trim(text),
            ),
          )
          .find(Boolean);
        const said = Number(told?.[1] ?? 0);
        const written = Number(one.getAttribute("data-values") ?? 0);
        const given = written || Math.max(0, ...givenTo(one));
        const isShort = given > all.length && (written > 0 || said === given);
        // Without React only the words are known. Bars for two hours each may stand for 48 hours.
        const isOdd =
          given === 0 && said > all.length && said % all.length !== 0 && said / all.length < 2.5;
        if (isShort || isOdd)
          found.push(
            note(
              "chart-marks",
              one,
              `${all.length} marks are drawn${given ? ` for ${given} values` : ""}${told ? `, and "${cutTo(trim(told[0]), 24)}" stands beside it` : ""}`,
              `${given || said} marks, or words that say how many are shown`,
              { properties: ["width", "min-width"] },
            ),
          );
      }
      // Parts that touch and have two hues, but the same lightness, are one part without colour.
      const paints = all.map(paintOf);
      for (let at = 1; at < all.length; at++) {
        const [before, now] = [boxes[at - 1], boxes[at]];
        const [left, right] = [paints[at - 1], paints[at]];
        const mark = all[at];
        if (!before || !now || !left || !right || !mark) continue;
        const gap = isRow
          ? Math.max(now.left - before.right, before.left - now.right)
          : Math.max(now.top - before.bottom, before.top - now.bottom);
        if (gap > 4 || left.drawn || right.drawn) continue;
        if ((left.colour[3] ?? 0) < 0.3 || (right.colour[3] ?? 0) < 0.3) continue;
        const isTold = (one_: Element) => one_.getAttribute("title") && one_.textContent;
        if (isTold(mark)) continue;
        const under = behind(one, now.x + now.width / 2, now.y + now.height / 2) ?? ground();
        const [a, b] = [over(left.colour, under), over(right.colour, under)];
        const apart = Math.hypot(...[0, 1, 2].map((part) => (a[part] ?? 0) - (b[part] ?? 0)));
        const ratio = ratioOf(a, b);
        if (apart < 40 || ratio >= 1.2) continue;
        // Bars that also differ in height tell the difference by it.
        if (isRow && Math.abs(before.height - now.height) > 3) continue;
        found.push(
          note(
            "grey-neighbours",
            mark,
            `${hex(a)} and ${hex(b)} stand beside each other and have ${ratio.toFixed(2)}:1 in grey`,
            "1.2:1 between neighbours, or another sign than the colour",
            { properties: ["background-color", "background", "fill"] },
          ),
        );
        break;
      }
    }
    return found;
  };

  // ---------------------------------------------------------------- what can be pressed

  const pathOf = (one: Element) => {
    const parts: string[] = [];
    for (
      let up: Element | null = one;
      up && up !== document.documentElement;
      up = up.parentElement
    ) {
      const same = [...(up.parentElement?.children ?? [])].filter(
        (it) => it.tagName === up?.tagName,
      );
      parts.unshift(`${up.tagName.toLowerCase()}:nth-of-type(${same.indexOf(up) + 1})`);
    }
    return parts.join(" > ");
  };

  const inList = "tbody tr, li, [role=row], [role=listitem]";
  const topLayer = () => {
    const open = [
      ...document.querySelectorAll<HTMLElement>(
        "[role=dialog], [role=alertdialog], dialog[open], [role=menu], [role=listbox], [popover]:popover-open",
      ),
    ].filter(isShown);
    return open.at(-1);
  };

  const controls: Tools["controls"] = () => {
    const top = topLayer();
    const from: ParentNode = top ?? document;
    const main = document.querySelector("main, [role=main]");
    const all = [
      ...from.querySelectorAll<HTMLElement>(
        "button, summary, [role=button], [role=tab], [role=combobox], [role=menuitem], [role=menuitemradio], [aria-haspopup]",
      ),
    ];
    // A row that is pressed as a whole and holds no link is often the only way to a page.
    const rows = [...from.querySelectorAll<HTMLElement>(inList)].flatMap((row): Control[] => {
      const isPressed = row.tabIndex >= 0 || getComputedStyle(row).cursor === "pointer";
      const isInside = row.parentElement?.closest(inList);
      if (
        !isPressed ||
        isInside ||
        !isShown(row) ||
        isOff(row) ||
        row.matches("[aria-selected=true]")
      )
        return [];
      if (row.matches("button, [role=button]") || row.querySelector("a[href]")) return [];
      // A press on a button in it is another matter, so its first words are pressed.
      const free = [...row.children].find(
        (it) => trim(it.textContent) && !it.querySelector("button, input, select, summary"),
      );
      // A row with a button that holds all of it is pressed there.
      if (!free) return [];
      const name = cutTo(trim(free.textContent), 48);
      const list = row.closest("table, ul, ol, [role=table], [role=grid], [role=list]");
      return [
        {
          ref: refOf(row),
          path: pathOf(free),
          name,
          key: `row ${name.replace(/[\d.,:%]+/g, "#")}`,
          group: `row ${list ? pathOf(list) : ""}`,
          around: !top && Boolean(main) && !main?.contains(row),
          inRow: true,
          kind: "row",
        },
      ];
    });
    const pressed = all.flatMap((one): Control[] => {
      if (!isShown(one) || isOff(one) || one.matches("a[href]:not([aria-haspopup])")) return [];
      if (one.matches("[role=tab][aria-selected=true]")) return [];
      const box = one.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) return [];
      const name = nameOf(one);
      const plain = name.replace(/[\d.,:%]+/g, "#");
      const looks = keyOf(one);
      const kind: Control["kind"] = one.matches("[role=tab]")
        ? "tab"
        : one.closest("th, [role=columnheader]")
          ? "sort"
          : one.matches("[aria-haspopup]:not([aria-haspopup=false]), [role=combobox]")
            ? "layer"
            : one.matches("summary, [aria-expanded]")
              ? "fold"
              : "button";
      return [
        {
          ref: refOf(one),
          path: pathOf(one),
          name: cutTo(name || short(one), 48),
          key: `${looks} ${plain}`,
          group: looks,
          around: !top && Boolean(main) && !main?.contains(one),
          inRow: Boolean(one.closest(inList)),
          kind,
        },
      ];
    });
    return [...pressed, ...rows];
  };

  /** What could be seen before anything was pressed. */
  let first: WeakSet<Element> | undefined;
  const remember = () => {
    first ??= new WeakSet([...document.querySelectorAll("body, body *")].filter(isShown));
  };
  const opened = () => {
    if (!first) return undefined;
    const isKnown = (one: Element | null) => !one || first?.has(one) === true;
    /** Another row of a list that was there before. */
    const isMore = (row: Element | null) => row && !isKnown(row) && isKnown(row.parentElement);
    const fields = [
      ...document.querySelectorAll(
        "input, select, textarea, [contenteditable=true], [role=combobox], [role=switch], [role=checkbox], [role=radio], [role=slider], [role=spinbutton]",
      ),
    ].filter((one) => isShown(one) && !isKnown(one) && !isMore(one.closest(inList)));
    const roots = new Set<Element>();
    for (const one of fields) {
      let root = one;
      while (root.parentElement && !isKnown(root.parentElement)) root = root.parentElement;
      roots.add(root);
    }
    let [around]: (Element | null)[] = [...roots];
    // Its parts can stand beside each other without anything new around them.
    while (around && ![...roots].every((one) => around?.contains(one)))
      around = around.parentElement;
    return around ?? undefined;
  };

  const isHit = (one: Element, x: number, y: number) => {
    const hit = document.elementFromPoint(x, y);
    return Boolean(hit && (one.contains(hit) || hit.contains(one)));
  };

  /**
   * How it looks and what it stands on. A half-clear ground that comes under the pointer, or a ring, can be seen on
   * one plane and not on another, and one row can have a word in a colour that the others do not have.
   */
  const looksOf = (one: Element) => {
    const parts = [keyOf(one)];
    for (let up: Element | null = one; up; up = up.parentElement) {
      const { backgroundColor, backgroundImage, color } = getComputedStyle(up);
      if (up === one) parts.push(color);
      const share = colourOf(backgroundColor)[3] ?? 0;
      if (share > 0) parts.push(backgroundColor);
      if (backgroundImage !== "none") parts.push(short(up));
      // Its own ground may go under the pointer, and a ring stands on what is around it.
      if (share > 0.995 && up !== one) break;
    }
    const inks = [...one.querySelectorAll("*")]
      .filter((it) => [...it.childNodes].some((node) => node.nodeType === Node.TEXT_NODE))
      .map((it) => getComputedStyle(it).color);
    return [...parts, ...new Set(inks)].join(" ");
  };

  const aim: Tools["aim"] = (ref) => {
    const one = elementAt(ref);
    if (!one?.isConnected || !isShown(one)) return null;
    const pointOf = () => {
      const line = one.matches("a") ? linesOf(one)[0] : undefined;
      const box = line ?? one.getBoundingClientRect();
      const [x, y] = [box.x + Math.min(box.width / 2, 60), box.y + box.height / 2];
      const isIn = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight;
      return box.width >= 2 && isIn && isHit(one, x, y) ? { x, y } : null;
    };
    const point = pointOf();
    if (point) return point;
    one.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    return pointOf();
  };

  /** Does something that scrolls, and puts everything back to where it was before it is drawn. */
  const inPlace = <Result>(work: () => Result): Result => {
    const placesOf = () =>
      [document.documentElement, ...document.querySelectorAll("body, body *")]
        .filter((one) => one.scrollTop !== 0 || one.scrollLeft !== 0)
        .map((one) => ({ one, top: one.scrollTop, left: one.scrollLeft }));
    const before = placesOf();
    const result = work();
    for (const { one } of placesOf())
      if (!before.some((it) => it.one === one))
        one.scrollTo({ top: 0, left: 0, behavior: "instant" });
    for (const { one, top, left } of before) one.scrollTo({ top, left, behavior: "instant" });
    return result;
  };

  const hoverable: Tools["hoverable"] = () => {
    const rows = "tbody tr, li, [role=row], [role=option], [role=menuitem]";
    const from: ParentNode = topLayer() ?? document;
    return inPlace(() => {
      const found = new Map<string, number>();
      const tries = new Map<string, number>();
      for (const one of from.querySelectorAll<HTMLElement>(`${pressable}, ${rows}`)) {
        if (!isShown(one) || isOff(one)) continue;
        const key = looksOf(one);
        const tried = tries.get(key) ?? 0;
        // When the first ones cannot be reached, something lies over all of them.
        if (found.has(key) || tried >= 4) continue;
        tries.set(key, tried + 1);
        if (aim(refOf(one))) found.set(key, refOf(one));
      }
      return [...found].map(([key, ref]) => ({ key, ref }));
    });
  };

  const focusable: Tools["focusable"] = () => {
    const from: ParentNode = topLayer() ?? document;
    return [
      ...from.querySelectorAll<HTMLElement>(
        "a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex], [contenteditable=true]",
      ),
    ]
      .filter((one) => one.tabIndex >= 0 && isShown(one) && !isOff(one))
      .map((one) => ({ ref: refOf(one), key: looksOf(one) }));
  };

  const focus: Tools["focus"] = (ref) => {
    const one = elementAt(ref);
    if (!one?.isConnected) return null;
    one.style.caretColor = "transparent";
    one.focus();
    if (document.activeElement !== one) return null;
    const { x, y, width, height } = one.getBoundingClientRect();
    return { box: { x, y, width, height }, visible: one.matches(":focus-visible") };
  };

  /** Goes through everything that can have the focus, and looks whether a bar that stays in the window lies over it. */
  const toTop = () => {
    for (const one of document.querySelectorAll("body *")) if (one.scrollTop > 0) one.scrollTop = 0;
    scrollTo(0, 0);
  };
  /** The bar over an element: it stays where it is while the element is scrolled. */
  const barOver = (hit: Element, one: Element) => {
    const scroller = scrollerOf(one);
    for (let up: Element | null = hit; up && !up.contains(one); up = up.parentElement) {
      const { position } = getComputedStyle(up);
      if (/fixed|sticky/.test(position)) return up;
      if (position === "absolute" && scroller && !scroller.contains(up)) return up;
    }
    return null;
  };
  const covered: Tools["covered"] = () => {
    toTop();
    const found = focusable().flatMap(({ ref }) => {
      const one = elementAt(ref);
      if (!one) return [];
      one.focus();
      if (document.activeElement !== one) return [];
      const box = one.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) return [];
      const spots = [
        [0.5, 0.5],
        [0.08, 0.15],
        [0.92, 0.15],
        [0.08, 0.85],
        [0.92, 0.85],
      ].map(([a = 0, b = 0]) => [box.x + box.width * a, box.y + box.height * b] as const);
      const hits = spots
        .filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight)
        .map(([x, y]) => document.elementFromPoint(x, y));
      if (hits.length < spots.length / 2) return [];
      const bars = hits.map((hit) =>
        hit && !one.contains(hit) && !hit.contains(one) ? barOver(hit, one) : null,
      );
      const bar = bars[0];
      if (!bar || bars.some((other) => !other)) return [];
      return [
        note(
          "focus-covered",
          one,
          `It has the focus and lies behind ${short(bar)}, which stays in the window`,
          "It is seen when it has the focus",
          // However many things go behind it, the bar is the cause.
          { key: `focus-covered ${keyOf(bar)}`, properties: ["scroll-margin", "scroll-padding"] },
        ),
      ];
    });
    (document.activeElement as HTMLElement | null)?.blur();
    toTop();
    return found;
  };

  // ---------------------------------------------------------------- everything else

  const seen: Tools["seen"] = () => {
    const layers = [
      ...document.querySelectorAll<HTMLElement>(
        "[role=dialog], [role=alertdialog], dialog[open], [role=menu], [role=listbox], [role=tooltip], [popover]:popover-open, [data-side]",
      ),
    ]
      .filter(isShown)
      .map((one) => `${short(one)} ${cutTo(trim(one.textContent), 80)}`);
    const words = [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((one) => linesOf(one).length > 0 && isShown(one))
      .map((one) => trim(one.textContent))
      .join("\n");
    const states = [
      ...document.querySelectorAll(
        "[aria-expanded], [aria-selected], [aria-pressed], [aria-sort], [aria-checked]",
      ),
    ]
      .map((one) =>
        ["aria-expanded", "aria-selected", "aria-pressed", "aria-sort", "aria-checked"]
          .map((name) => one.getAttribute(name))
          .join(""),
      )
      .join(" ");
    return {
      url: location.href,
      layers,
      words: `${words}\n${states}`,
      main: trim(document.querySelector("main, [role=main]")?.textContent),
      title: trim(document.querySelector("h1")?.textContent) || document.title,
      opens: window.__liveryOpens ?? [],
    };
  };

  /** Where the element comes from: the places of the source, from the inside outwards, and the rule of the style sheet. */
  const where: Tools["where"] = (ref, properties) => {
    const one = elementAt(ref);
    const frames: Frame[][] = [];
    if (!one) return { frames, classes: [], words: "" };
    const key = Object.keys(one).find((name) => name.startsWith("__reactFiber$"));
    interface Fiber {
      _debugStack?: Error | string;
      _debugOwner?: Fiber | null;
    }
    let fiber = key ? (one as unknown as Record<string, Fiber>)[key] : undefined;
    while (fiber && frames.length < 12) {
      const stack =
        typeof fiber._debugStack === "string"
          ? fiber._debugStack
          : (fiber._debugStack?.stack ?? "");
      const places = [...stack.matchAll(/(https?:\/\/[^\s)]+?):(\d+):(\d+)/g)]
        .map((match) => ({
          url: match[1] ?? "",
          line: Number(match[2]),
          column: Number(match[3]),
        }))
        .filter((place) => !/node_modules|\/@react-refresh|\/@vite|\/@id\//.test(place.url));
      if (places.length > 0) frames.push(places.slice(0, 2));
      fiber = fiber._debugOwner ?? undefined;
    }
    let rule: { selector: string; file?: string } | undefined;
    const search = (rules: CSSRuleList, file: string | undefined, around: string) => {
      for (const it of rules) {
        if (it instanceof CSSStyleRule) {
          const selector = it.selectorText.includes("&")
            ? it.selectorText.replaceAll("&", around)
            : around && it.parentRule instanceof CSSStyleRule
              ? `${around} ${it.selectorText}`
              : it.selectorText;
          let fits = false;
          try {
            fits = one.matches(
              selector
                .replace(/::[\w-]+(\([^)]*\))?/g, "")
                .replace(/:(hover|focus-visible|focus|active)/g, ""),
            );
          } catch {
            // A selector that only a style sheet may have.
          }
          if (fits && properties.some((name) => it.style.getPropertyValue(name)))
            rule = { selector, ...(file && { file }) };
          if (it.cssRules.length > 0) search(it.cssRules, file, selector);
        } else if ("cssRules" in it) {
          if (it instanceof CSSMediaRule && !matchMedia(it.conditionText).matches) continue;
          search((it as CSSGroupingRule).cssRules, file, around);
        } else if (it instanceof CSSImportRule && it.styleSheet)
          search(it.styleSheet.cssRules, it.href, around);
      }
    };
    if (properties.length > 0)
      for (const sheet of document.styleSheets)
        try {
          const node = sheet.ownerNode instanceof Element ? sheet.ownerNode : undefined;
          search(sheet.cssRules, node?.getAttribute("data-vite-dev-id") ?? undefined, "");
        } catch {
          // A sheet of another site does not show its rules.
        }
    return {
      frames,
      ...(rule && { rule }),
      classes: [one, one.parentElement, one.parentElement?.parentElement].flatMap((it) =>
        it ? classesOf(it) : [],
      ),
      words: trim(
        [...one.childNodes].find((node) => node.nodeType === 3 && node.nodeValue?.trim())
          ?.nodeValue,
      ),
    };
  };

  const written = new WeakMap<Element, string[][]>();
  window.__livery = {
    geometry,
    contrast,
    marks,
    room,
    squeezed,
    controls,
    remember,
    opened,
    hoverable,
    aim,
    focusable,
    focus,
    blur: () => (document.activeElement as HTMLElement | null)?.blur(),
    top: toTop,
    covered,
    seen,
    find: (path) => {
      const one = document.querySelector(path);
      return one && isShown(one) ? refOf(one) : -1;
    },
    box: (ref, scroll) => {
      const one = elementAt(ref);
      if (!one?.isConnected) return null;
      if (scroll) one.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      const { x, y, width, height } = one.getBoundingClientRect();
      return width > 0 && height > 0 ? { x, y, width, height } : null;
    },
    spot: (ref) => {
      const one = elementAt(ref);
      if (!one?.isConnected) return null;
      const lineOf = () => {
        const [box] = one.matches("input, textarea") ? [one.getBoundingClientRect()] : linesOf(one);
        return box && box.width >= 2 ? box : undefined;
      };
      const isIn = (box: DOMRect) =>
        box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
      let box = lineOf();
      if (box && !isIn(box)) {
        one.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
        box = lineOf();
      }
      if (!box || !isIn(box)) return null;
      const { x, width } = box;
      let { y, height } = box;
      // A line under the words is not the ground of them.
      if (!one.matches("input, textarea")) {
        const letters = Math.min(height, Number.parseFloat(getComputedStyle(one).fontSize) * 0.8);
        [y, height] = [y + (height - letters) / 2, letters];
      }
      const isFree = [0.1, 0.5, 0.9].every((part) => {
        const hit = document.elementFromPoint(x + width * part, y + height / 2);
        return !hit || one.contains(hit) || hit.contains(one);
      });
      return isFree ? { x, y, width, height } : null;
    },
    where,
    shifts: () => {
      const all = window.__liveryShifts ?? [];
      const sum = all.reduce((most, one) => most + one.value, 0);
      const [worst] = [...all].sort((one, other) => other.value - one.value);
      window.__liveryShifts = [];
      if (!worst || worst.by < 3 || !worst.node?.isConnected) return [];
      // A little of the page by a little is not seen. One line that jumps is.
      if (sum < 0.02 && worst.by < 40) return [];
      return [
        note(
          "shift",
          worst.node,
          `It moved by ${worst.by}px while the page was loading${worst.came?.isConnected ? `, when ${elementOf(worst.came)} came` : ""}`,
          "Nothing that is in sight moves when the content comes",
          { properties: ["height", "min-height", "margin"] },
        ),
      ];
    },
    still: () => {
      const all = document
        .getAnimations()
        .filter(
          (one) =>
            one.playState !== "finished" &&
            one.effect?.getTiming().iterations !== Infinity &&
            one.timeline === document.timeline,
        );
      for (const one of all) one.finish();
      return all.length > 0;
    },
    links: () => [
      ...new Set(
        [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
          .map((one) => one.href)
          .filter((href) => href.startsWith(location.origin)),
      ),
    ],
    describe: (ref, rule, measured, required) =>
      note(rule, elementAt(ref) ?? document.body, measured, required, {
        properties: ["outline", "box-shadow", "border", "background"],
      }),
    hide: (ref, hidden) => {
      const one = elementAt(ref);
      if (!one) return;
      const off = {
        // The words would fade, and still be in the picture.
        transition: "none",
        color: "transparent",
        "-webkit-text-fill-color": "transparent",
        "text-decoration-color": "transparent",
        "text-shadow": "none",
      };
      const { style } = one;
      if (hidden)
        written.set(
          one,
          Object.keys(off).map((name) => [
            name,
            style.getPropertyValue(name),
            style.getPropertyPriority(name),
          ]),
        );
      for (const [name, value] of Object.entries(off))
        if (hidden) style.setProperty(name, value, "important");
        else style.removeProperty(name);
      if (hidden) return;
      // What the application had written there itself comes back.
      for (const [name = "", value = "", priority] of written.get(one) ?? [])
        if (value) style.setProperty(name, value, priority);
    },
    /** Gives the names on the page sixty letters, as a real name can have. */
    lengthen: (isObject) => {
      const long = "Archive of the Northern Institute for Applied Oceanography, II";
      /** The first word that is seen in it, however deep it stands. A sign or a number is no name. */
      const wordIn = (one: Element) => {
        const all = document.createTreeWalker(one, NodeFilter.SHOW_TEXT);
        for (let node = all.nextNode(); node; node = all.nextNode()) {
          const around = node.parentElement;
          if (!around || !/\p{L}|\d{3}/u.test(node.nodeValue ?? "")) continue;
          if (trim(node.nodeValue).length < 3 || !isShown(around)) continue;
          if (around.closest("svg, [aria-hidden=true]")) continue;
          const { width, height } = around.getBoundingClientRect();
          if (width > 2 && height > 2) return node;
        }
        return undefined;
      };
      const change = (all: Iterable<Element>) => {
        const nodes = new Set([...all].flatMap((one) => wordIn(one) ?? []));
        for (const node of nodes) node.nodeValue = long;
        return nodes.size;
      };
      // The name of a row leads to it. Where the whole row is pressed, it is what stands out in it. A row that
      // leads nowhere, such as a step, has a word of the project and no name. Neither has one with a name that leads
      // nowhere and a link such as "Show all" at its end.
      const rows = change(
        [...document.querySelectorAll("main tbody tr, main li, main [role=row]")].flatMap((row) => {
          const link = row.querySelector("a[href]");
          const head = row.querySelector(":scope > :is(th, [role=rowheader])");
          if (link && head && trim(head.textContent) && !head.contains(link)) return [];
          return link ?? row.querySelector(":is(button, [role=button]) :is(b, strong)") ?? [];
        }),
      );
      // The title of a list is the project's own and stays short. That of an object is its name.
      return isObject ? rows + change(document.querySelectorAll("main h1")) : rows;
    },
    kind: (recipes) => {
      interface Fiber {
        type?: { name?: string; displayName?: string } | string | null;
        child?: Fiber | null;
        sibling?: Fiber | null;
        stateNode?: unknown;
      }
      // A form that lies over the page is there while it is closed, and draws nothing.
      const isDrawn = (fiber: Fiber): boolean => {
        const below: Fiber[] = fiber.child ? [fiber.child] : [];
        for (let steps = 0; below.length > 0 && steps < 5000; steps++) {
          const one = below.pop() as Fiber;
          if (one.stateNode instanceof HTMLElement && isShown(one.stateNode)) return true;
          if (one.sibling) below.push(one.sibling);
          if (one.child) below.push(one.child);
        }
        return false;
      };
      // The components have their names while the project is being worked on.
      const host = [...document.querySelectorAll("body > *")].find((one) =>
        Object.keys(one).some((name) => name.startsWith("__reactContainer$")),
      );
      const key = host && Object.keys(host).find((name) => name.startsWith("__reactContainer$"));
      const byName = new Map(Object.entries(recipes).map(([recipe, name]) => [name, recipe]));
      const found: string[] = [];
      const root = key ? (host as unknown as Record<string, Fiber>)[key] : undefined;
      const stack: Fiber[] = root ? [root] : [];
      for (let steps = 0; stack.length > 0 && steps < 50_000; steps++) {
        const fiber = stack.pop() as Fiber;
        const name =
          typeof fiber.type === "string" ? "" : (fiber.type?.displayName ?? fiber.type?.name ?? "");
        const recipe = byName.get(name);
        if (recipe && isDrawn(fiber)) found.push(recipe);
        if (fiber.sibling) stack.push(fiber.sibling);
        if (fiber.child) stack.push(fiber.child);
      }
      const rows = document.querySelectorAll("main tbody tr, main [role=row], main li").length;
      // Beside its rows a list can have a place that is still empty, such as that of the chosen record.
      const isNothing = /^(empty|no-match|error|loading)$/;
      const special = found.filter(
        (one) => one !== "frame" && !(rows > 0 && isNothing.test(one) && found.includes("list")),
      );
      // An object that lies over its list, or a form over it, is what the page shows.
      const last = ["form", "object", "settings", "empty", "no-match", "error", "loading"].find(
        (one) => special.includes(one),
      );
      if (last || special[0]) return last ?? special[0] ?? "";
      const fields = document.querySelectorAll(
        "main input, main select, main textarea, form input",
      ).length;
      const password = document.querySelector("input[type=password]");
      if (password && fields < 5) return "sign-in";
      if (fields >= 3 && fields * 3 > rows) return "form";
      if (rows >= 4) return "list";
      return location.pathname === "/" ? "overview" : "object";
    },
  };
}
