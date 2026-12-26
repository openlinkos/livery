import { constants } from "@openlinkos/livery-spec";

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

const cuts = (overflow: string) => overflow === "hidden" || overflow === "clip";
const scrolls = (overflow: string) => overflow === "auto" || overflow === "scroll";

/** Nothing is left of an element with such a clip: `inset(50%)`, `rect(0px, 0px, 0px, 0px)`. */
function isClippedAway({ clip, clipPath }: CSSStyleDeclaration): boolean {
  const share = Number(/^inset\(([\d.]+)%/.exec(clipPath)?.[1] ?? 0);
  const edges = clip.match(/[\d.]+(?=px)/g)?.map(Number) ?? [];
  const [top = 0, right = 0, bottom = 0, left = 0] = edges;
  return share >= 50 || (edges.length === 4 && (right - left <= 1 || bottom - top <= 1));
}

/**
 * What is left of a box in an element after everything around it that cuts. What only has to be
 * scrolled to is still there.
 */
function uncut(element: Element, box: Box): Box | undefined {
  let { left, top, right, bottom } = box;
  let from: Element | null = element;
  let position = "static";
  while (from && from !== document.documentElement) {
    const style = getComputedStyle(from);
    if (isClippedAway(style)) return undefined;
    // What is placed absolutely is not cut by what lies between it and what it is placed in.
    const passes = position === "absolute" && style.position === "static";
    if (position !== "fixed" && !passes) {
      const edge = from.getBoundingClientRect();
      // In what scrolls it can be brought to any place that the frame has.
      if (scrolls(style.overflowX)) [left, right] = [edge.left, edge.right];
      if (scrolls(style.overflowY)) [top, bottom] = [edge.top, edge.bottom];
      if (cuts(style.overflowX)) {
        left = Math.max(left, edge.left);
        right = Math.min(right, edge.right);
      }
      if (cuts(style.overflowY)) {
        top = Math.max(top, edge.top);
        bottom = Math.min(bottom, edge.bottom);
      }
    }
    if (!passes) position = style.position;
    from = from.parentElement;
  }
  // Nobody can scroll to what lies before the start of the page.
  top = Math.max(top, -window.scrollY);
  if (getComputedStyle(document.documentElement).direction === "ltr") {
    left = Math.max(left, -window.scrollX);
  }
  return right - left > 1 && bottom - top > 1 ? { left, top, right, bottom } : undefined;
}

const shown = (element: Element) =>
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

/** With the line of a drawing, which its box leaves out. */
function boxOf(element: Element): Box & { readonly width: number; readonly height: number } {
  const box = element.getBoundingClientRect();
  const { stroke, strokeWidth } = getComputedStyle(element);
  const line = element instanceof SVGGeometryElement && stroke !== "none";
  const half = line ? Number.parseFloat(strokeWidth) / 2 : 0;
  return new DOMRect(box.x - half, box.y - half, box.width + 2 * half, box.height + 2 * half);
}

/** Said to assistive technology and to nobody else. */
const isSpoken = (element: Element) => element.closest("[data-livery-hidden]") !== null;

/** Hidden by an element that is no part, which only the component itself can have done. */
function isLeftOut(holder: Element, part: Element): boolean {
  for (let from = holder; from !== part; from = from.parentElement as Element) {
    const { width, height } = from.getBoundingClientRect();
    // As libraries hide what is only for forms.
    const isDot = width <= 1 && height <= 1 && cuts(getComputedStyle(from).overflowX);
    if (isDot || isClippedAway(getComputedStyle(from))) return true;
  }
  return isSpoken(holder);
}

/** The pieces of text in a part that belong to no other part in it. */
function* textIn(part: Element): Generator<{ text: string; holder: Element; box: DOMRect }> {
  const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const holder = node.parentElement;
    // Without the marks for the direction, which nobody sees.
    const text = node.textContent?.replaceAll(/\p{Cf}/gu, "").trim();
    if (!text || holder?.closest("[data-livery]") !== part || isLeftOut(holder, part)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    yield { text, holder, box: range.getBoundingClientRect() };
  }
}

const short = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

/**
 * Why a person does not see a part, or its text. Undefined when they do. Text may be cut at its end,
 * but two letters have to be left of it, and one line in its whole height.
 */
export function unseenBecause(part: HTMLElement): string | undefined {
  // It has no box of its own. What is in it is looked at by itself.
  if (getComputedStyle(part).display === "contents") return undefined;
  if (!shown(part)) return "it is not shown";
  const box = boxOf(part);
  // An empty line, or a list without entries. There is nothing to see.
  const isBlank = part.textContent?.trim() === "" && !part.querySelector("svg, img, input");
  if (isBlank && Math.max(box.width, box.height) > 1) return undefined;
  const inside = () => [...part.querySelectorAll("*")].some((one) => shown(one) && see(one));
  const see = (one: Element) => uncut(one, boxOf(one)) !== undefined;
  if (!uncut(part, box) && !inside()) {
    return `nothing of it is left: ${Math.round(box.width)} by ${Math.round(box.height)} pixels`;
  }
  for (const { text, holder, box } of textIn(part)) {
    // Hidden inside a part that is shown: a style cannot do that, so the component has.
    if (!shown(holder)) continue;
    const left = uncut(holder, box);
    const letter = Number.parseFloat(getComputedStyle(holder).fontSize);
    const width = left ? left.right - left.left : 0;
    if (width < Math.min(box.width - 1, 2 * letter)) {
      return `of “${short(text)}” ${Math.round(width)} pixels are left`;
    }
    const height = left ? left.bottom - left.top : 0;
    if (height < Math.min(box.height - 1, 0.8 * letter)) {
      return `of “${short(text)}” ${Math.round(height)} pixels are left in height`;
    }
  }
  return undefined;
}

const controls = "a[href], button, input, select, textarea, [tabindex]";

/** Half of a button is left, or of a long link enough to know it by. */
function isMostlyThere(control: Element): boolean {
  const box = boxOf(control);
  const left = uncut(control, box);
  const enough = (size: number) => Math.min(size / 2, 16);
  return (
    left !== undefined &&
    left.right - left.left >= enough(box.width) &&
    left.bottom - left.top >= enough(box.height)
  );
}

/**
 * What the keyboard reaches in a part and nobody sees, because something around it cuts it off. It
 * can belong to another component that this one consists of.
 */
export function controlsCutOff(part: HTMLElement): HTMLElement[] {
  return [...part.querySelectorAll<HTMLElement>(controls)].filter(
    (one) =>
      one.tabIndex >= 0 &&
      shown(one) &&
      !one.closest("[aria-hidden=true], [inert]") &&
      !isMostlyThere(one),
  );
}

/** How much smaller or larger an element is drawn than its size in CSS says. */
function scaleOf(element: Element): number {
  let scale = 1;
  for (let from: Element | null = element; from; from = from.parentElement) {
    const { transform, scale: own } = getComputedStyle(from);
    if (transform !== "none") {
      const { a, b, c, d } = new DOMMatrixReadOnly(transform);
      scale *= Math.sqrt(Math.abs(a * d - b * c));
    }
    if (own !== "none") {
      const [x = 1, y = x] = own.split(" ").map(Number);
      scale *= Math.sqrt(x * y);
    }
  }
  return scale;
}

/** Text that is drawn smaller than anybody can read, however the page came to it. */
export function smallText(): string[] {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const small = new Set<string>();
  while (walker.nextNode()) {
    const holder = walker.currentNode.parentElement;
    const text = walker.currentNode.textContent?.trim();
    if (!text || !holder?.closest("[data-livery]") || isSpoken(holder) || !shown(holder)) continue;
    if (holder.matches("script, style, option")) continue;
    const size = Number.parseFloat(getComputedStyle(holder).fontSize) * scaleOf(holder);
    if (size < constants.smallestText - 0.1) small.add(`“${short(text)}” has ${size.toFixed(1)}px`);
  }
  for (const input of document.querySelectorAll<HTMLElement>(
    "[data-livery] :is(input, textarea)",
  )) {
    if (isSpoken(input) || !shown(input) || !("value" in input)) continue;
    const size = Number.parseFloat(getComputedStyle(input).fontSize);
    if (size < constants.smallestText - 0.1) small.add(`a field has ${size}px`);
  }
  return [...small];
}
