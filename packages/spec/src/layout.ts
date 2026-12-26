// What can be wrong with the layout of a whole page, whatever its style looks like.

/** Something on a page that nobody meant to happen. */
export interface LayoutProblem {
  readonly kind: LayoutProblemKind;
  /** The part it happens to, inside its component: `table.cell › identity.name`. */
  readonly part: string;
  /** The words it happens to, or the name of the control. */
  readonly text: string;
  /** What is wrong, with figures. */
  readonly detail: string;
}

/** What `layoutProblems` looks for. */
export const layoutProblemKinds = {
  sideways: "The page is wider than the window, so that it moves sideways.",
  cut: "Words or a control are cut off, and nothing shows the rest of them.",
  squeezed: "Words have so little room that hardly a letter of them is left in a line.",
  overlap: "Two things that belong to the same layer are on top of each other.",
  "empty-end": "The page goes on for a long way after the last thing on it.",
} as const;
export type LayoutProblemKind = keyof typeof layoutProblemKinds;

/**
 * Looks for problems in the layout of the page that is shown, with the window as wide as it is. It
 * knows nothing of the style and nothing of the page, so what it finds before and after a change of
 * the style can be compared.
 *
 * The function uses nothing from outside itself. A test calls it, and `page.evaluate(layoutProblems)`
 * of Playwright does too.
 */
export function layoutProblems(): LayoutProblem[] {
  // Rounding, and a glyph that reaches over its box, are no problems.
  const slack = 2;
  // In these a text can be longer than its place. They show the rest of it at the pointer and the
  // focus, or a person moves through it as in every field.
  const showTheRest = new Set([
    "combobox",
    "command-palette",
    "date-time-input",
    "duration-input",
    "filter-bar",
    "identity",
    "line-chart",
    "number-input",
    "object-switcher",
    "save-bar",
    "search-input",
    "secret-input",
    "select",
    "table",
    "text-input",
    "time-range-input",
  ]);

  interface Box {
    readonly left: number;
    readonly right: number;
    readonly top: number;
    readonly bottom: number;
  }
  /** Words in a line, or a control. */
  interface Thing {
    readonly element: Element;
    readonly text: string;
    readonly control: boolean;
    readonly boxes: readonly Box[];
  }

  const problems: LayoutProblem[] = [];
  const styles = new Map<Element, CSSStyleDeclaration>();
  const styleOf = (element: Element): CSSStyleDeclaration => {
    const style = styles.get(element) ?? getComputedStyle(element);
    styles.set(element, style);
    return style;
  };
  const partOf = (element: Element): string => {
    const names: string[] = [];
    for (let at: Element | null = element; at && names.length < 3; at = at.parentElement) {
      const name = at.getAttribute("data-livery");
      if (name) names.unshift(name);
    }
    return names.join(" › ") || element.tagName.toLowerCase();
  };
  const report = (kind: LayoutProblemKind, { element, text }: Thing, detail: string) => {
    problems.push({ kind, part: partOf(element), text: text.slice(0, 60), detail });
  };

  /** Parents outward, also out of a shadow root. */
  const outward = function* (element: Element): Generator<Element> {
    for (let at: Element | null = element.parentElement; at; at = at.parentElement) yield at;
  };
  const isDrawn = (element: Element): boolean =>
    [element, ...outward(element)].every((at) => styleOf(at).clipPath === "none") &&
    element.checkVisibility({ visibilityProperty: true });
  const isShown = (element: Element): boolean => {
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    for (const at of [element, ...outward(element)]) {
      const { clipPath, position } = styleOf(at);
      // Words that are only read out, and what waits outside the window until it is needed.
      if (clipPath !== "none") return false;
      const { width, height } = at.getBoundingClientRect();
      if (position === "absolute" && width <= 1 && height <= 1) return false;
      if (at.matches("[inert], [aria-hidden='true'] [tabindex], option")) return false;
    }
    return true;
  };

  const things: Thing[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement;
    const text = node.textContent?.trim() ?? "";
    if (!element || !text || element.closest("script, style, noscript, svg, textarea")) continue;
    // What draws itself as a grid of cells is not laid out by CSS.
    if (element.closest("[data-livery='terminal.screen'], [data-livery='page.skip']")) continue;
    if (!isShown(element)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const boxes = [...range.getClientRects()].filter(
      ({ width, height }) => width > 0 && height > 0,
    );
    if (boxes.length > 0) things.push({ element, text, control: false, boxes });
  }
  for (const element of document.querySelectorAll(
    "button, a[href], input, select, textarea, [role='button'], [role='tab'], [role='switch']",
  )) {
    if (!isShown(element)) continue;
    const box = element.getBoundingClientRect();
    // A library may put an input of no size beside a control, for forms.
    if (box.width <= 1 || box.height <= 1) continue;
    const text = element.getAttribute("aria-label") ?? element.textContent?.trim() ?? "";
    things.push({ element, text, control: true, boxes: [box] });
  }

  // Sideways.
  const page = document.documentElement;
  if (page.scrollWidth > page.clientWidth + 1) {
    const widest = things
      .filter(({ boxes }) => boxes.some(({ right, left }) => right > page.clientWidth || left < 0))
      .at(0) ?? { element: document.body, text: "", control: false, boxes: [] };
    report("sideways", widest, `${page.scrollWidth} px in a window of ${page.clientWidth} px`);
  }

  // Cut, and squeezed.
  for (const thing of things) {
    const { element, boxes, control, text } = thing;
    const left = Math.min(...boxes.map((box) => box.left));
    const right = Math.max(...boxes.map((box) => box.right));
    const top = Math.min(...boxes.map((box) => box.top));
    const bottom = Math.max(...boxes.map((box) => box.bottom));

    const lines = new Set(boxes.map((box) => Math.round(box.top))).size;
    const letters = [...text].length;
    if (!control && letters >= 4 && lines >= 3 && letters / lines < 2.5) {
      report("squeezed", thing, `${letters} letters in ${lines} lines`);
      continue;
    }

    // A box that scrolls shows everything in it. From there on outward, only the box itself counts.
    let [seenAcross, seenDown] = [true, true];
    for (const at of [element, ...outward(element)]) {
      if (at === page || at === document.body) break;
      const { overflowX, overflowY, textOverflow, position } = styleOf(at);
      const box = at.getBoundingClientRect();
      if (seenAcross && /hidden|clip/.test(overflowX)) {
        const over = Math.max(right - box.right, box.left - left);
        if (over > slack) {
          const owner = at.closest("[data-livery]")?.getAttribute("data-livery")?.split(".")[0];
          const rest = textOverflow === "ellipsis" && owner && showTheRest.has(owner);
          const room = Math.min(right, box.right) - Math.max(left, box.left);
          if (!rest) report("cut", thing, `${Math.round(over)} px missing at the side`);
          else if (room < Math.min(40, right - left - slack)) {
            report("squeezed", thing, `${Math.round(room)} px of ${Math.round(right - left)}`);
          }
          break;
        }
      }
      if (seenDown && /hidden|clip/.test(overflowY)) {
        const over = Math.max(bottom - box.bottom, box.top - top);
        // The line of a text is higher than what is drawn of it.
        if (over > Math.max(slack, (boxes[0]?.bottom ?? 0) - (boxes[0]?.top ?? 0) - 12)) {
          report("cut", thing, `${Math.round(over)} px missing above or below`);
          break;
        }
      }
      if (/auto|scroll/.test(overflowX)) seenAcross = false;
      if (/auto|scroll/.test(overflowY)) seenDown = false;
      if (position === "fixed" || (!seenAcross && !seenDown)) break;
    }
    // Outside the window, in something that does not scroll, such as a dialog.
    if (seenAcross && (left < -slack || right > page.clientWidth + slack)) {
      const fixed = [element, ...outward(element)].some((at) => styleOf(at).position === "fixed");
      if (fixed) report("cut", thing, "outside the window");
    }
  }

  // Overlap. What floats above the page, or stays while the page moves under it, is another layer.
  const layerOf = (element: Element): Element => {
    for (const at of [element, ...outward(element)]) {
      const { position } = styleOf(at);
      if (position === "fixed" || position === "sticky") return at;
      if (
        at.matches("dialog, [popover], [role='dialog'], [role='alertdialog'], [role='listbox']")
      ) {
        return at;
      }
    }
    return page;
  };
  interface Piece extends Box {
    readonly thing: Thing;
    readonly layer: Element;
  }
  const pieces: Piece[] = things
    .flatMap((thing) => {
      const layer = layerOf(thing.element);
      // Only what can be seen of it: a row under the head of its table is not on top of anything.
      const windows = [thing.element, ...outward(thing.element)]
        .filter((at) =>
          /hidden|clip|auto|scroll/.test(styleOf(at).overflowX + styleOf(at).overflowY),
        )
        .map((at) => at.getBoundingClientRect());
      return thing.boxes.map((box): Piece => {
        const line = thing.control ? 0 : (box.bottom - box.top) * 0.2;
        return {
          thing,
          layer,
          left: Math.max(box.left, ...windows.map((one) => one.left)),
          right: Math.min(box.right, ...windows.map((one) => one.right)),
          top: Math.max(box.top + line, ...windows.map((one) => one.top)),
          bottom: Math.min(box.bottom - line, ...windows.map((one) => one.bottom)),
        };
      });
    })
    .filter(({ left, right, top, bottom }) => right - left > slack && bottom - top > slack)
    .sort((a, b) => a.top - b.top);
  const seen = new Set<string>();
  pieces.forEach((one, index) => {
    for (let next = index + 1; next < pieces.length; next++) {
      const other = pieces[next];
      if (!other || other.top >= one.bottom - slack) break;
      const across = Math.min(one.right, other.right) - Math.max(one.left, other.left);
      const down = Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top);
      if (across <= slack || down <= slack || one.layer !== other.layer) continue;
      const [a, b] = [one.thing.element, other.thing.element];
      if (a.contains(b) || b.contains(a)) continue;
      // A control may lie over its own words on purpose: a row that is a link, a field with a button.
      if (one.thing.control || other.thing.control) {
        const fields = "input, textarea, select, a, [data-livery$='.opener']";
        if (a.matches(fields) || b.matches(fields) || a.closest("label") || b.closest("label")) {
          continue;
        }
      }
      const key = `${partOf(a)} ${one.thing.text} ${partOf(b)} ${other.thing.text}`;
      if (seen.has(key)) continue;
      seen.add(key);
      report(
        "overlap",
        one.thing,
        `with “${other.thing.text.slice(0, 40)}” in ${partOf(b)}, ${Math.round(across)} × ${Math.round(down)} px`,
      );
    }
  });

  // Empty end, of whatever moves the page.
  const main = document.querySelector("main");
  const movers = main
    ? [main, ...outward(main)].filter(
        (at) => at === page || /auto|scroll/.test(styleOf(at).overflowY),
      )
    : [page];
  for (const mover of movers) {
    const height = mover.scrollHeight;
    if (height <= mover.clientHeight + 1) continue;
    const start =
      mover === page ? -mover.scrollTop : mover.getBoundingClientRect().top - mover.scrollTop;
    // An empty box is nothing, unless a component draws something with it.
    const last: number[] = [];
    const inside = document.createTreeWalker(mover, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let node = inside.nextNode(); node; node = inside.nextNode()) {
      const element = node instanceof Element ? node : node.parentElement;
      if (!element) continue;
      const drawn = "svg, img, canvas, video, input, select, textarea, button, [data-livery]:empty";
      if (node === element ? !element.matches(drawn) : !node.textContent?.trim()) continue;
      if (!isDrawn(element)) continue;
      const range = document.createRange();
      range.selectNode(node);
      last.push(range.getBoundingClientRect().bottom - start);
    }
    const rest = height - Math.max(mover.clientHeight, ...last);
    if (rest > window.innerHeight / 2) {
      report(
        "empty-end",
        { element: mover, text: "", control: false, boxes: [] },
        `${Math.round(rest)} px of nothing at the end of ${height} px`,
      );
    }
  }
  return problems;
}

/** Problems as lines of a message. */
export const writeLayoutProblems = (problems: readonly LayoutProblem[]): string =>
  problems
    .map(({ kind, part, text, detail }) => `- ${kind}: ${part}${text && ` “${text}”`}, ${detail}`)
    .join("\n");
