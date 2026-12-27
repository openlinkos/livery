/**
 * How the example application comes into being in a style, and how it changes into another one. Everything is read
 * from the running page: the planes that it is made of, and its words. No style is known here, and nothing is
 * changed in the page. An animation covers what is there and leaves it when it ends.
 *
 * Only `transform` and `opacity` move, so that the browser needs no layout and no script for it.
 */
interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Word {
  node: HTMLElement;
  /** What it says. The same words in another style are the same thing. */
  says: string;
  /** Where the letters are. */
  at: Box;
  /** The element that they stand in. */
  box: Box;
  opacity: number;
  /** It belongs to the page and not to the frame around the pages. */
  page: boolean;
}

export interface Scene {
  width: number;
  height: number;
  words: Word[];
  /** The largest grounds that have a colour, but for the one that covers everything. */
  planes: { node: HTMLElement; at: Box; opacity: number; page: boolean }[];
  /** Drawings, such as a chart. */
  drawings: { node: SVGElement; at: Box; page: boolean }[];
  /** What is pressed or filled in. */
  controls: Box[];
  page: HTMLElement | null;
}

/** More than these are not told apart, and each costs a layer. */
const most = { words: 72, planes: 14, drawings: 16, controls: 90 };
const soft = "cubic-bezier(0.22, 1, 0.36, 1)";
const across = "cubic-bezier(0.65, 0, 0.2, 1)";

const boxOf = ({ x, y, width, height }: DOMRect): Box => ({ x, y, width, height });
const sees = (view: Window, { x, y, width, height }: Box) =>
  width > 1 &&
  height > 1 &&
  x < view.innerWidth &&
  y < view.innerHeight &&
  x + width > 0 &&
  y + height > 0;

/** The digits of some libraries stand in a shadow root, and the number is a property of the element. */
const numberIn = (one: Element) =>
  (one as unknown as { _data?: { valueAsString?: string } })._data?.valueAsString ?? "";

/** Reads the application as it stands. Nothing is written, so the browser lays it out once at most. */
export function sceneOf(view: Window): Scene {
  const page = view.document.querySelector<HTMLElement>("main");
  const { innerWidth: width, innerHeight: height } = view;
  const styles = new Map<Element, CSSStyleDeclaration>();
  const styleOf = (one: Element) => {
    let found = styles.get(one);
    if (!found) {
      found = view.getComputedStyle(one);
      styles.set(one, found);
    }
    return found;
  };
  const inPage = (one: Element) => page?.contains(one) ?? true;

  const words = new Map<HTMLElement, Word>();
  const add = (host: HTMLElement, says: string, at: Box) => {
    if (!says || !sees(view, at) || at.height > 160 || words.has(host)) return;
    const style = styleOf(host);
    if (style.visibility === "hidden" || style.transform !== "none") return;
    words.set(host, {
      node: host,
      says,
      at,
      box: boxOf(host.getBoundingClientRect()),
      opacity: Number(style.opacity),
      page: inPage(host),
    });
  };
  const texts = view.document.createTreeWalker(view.document.body, 4 /* text */);
  const range = view.document.createRange();
  while (words.size < 400 && texts.nextNode()) {
    const text = texts.currentNode;
    const says = text.textContent?.trim().toLowerCase() ?? "";
    let host = text.parentElement;
    // What stands within a line cannot be moved by itself.
    while (host && /^(inline|contents)$/.test(styleOf(host).display)) host = host.parentElement;
    if (!says || !host || host.closest("svg, script, style")) continue;
    range.selectNodeContents(text);
    add(host, says, boxOf(range.getBoundingClientRect()));
  }
  for (const one of view.document.body.querySelectorAll<HTMLElement>("number-flow-react"))
    if (one.parentElement)
      add(one.parentElement, numberIn(one), boxOf(one.getBoundingClientRect()));
  // Of two that stand in each other only the inner one moves.
  for (const host of [...words.keys()])
    for (let above = host.parentElement; above; above = above.parentElement) words.delete(above);

  const planes: Scene["planes"] = [];
  const all = [...view.document.body.querySelectorAll<HTMLElement>("*")];
  for (const node of all) {
    if (planes.length >= most.planes) break;
    if (node instanceof SVGElement || planes.some((one) => one.node.contains(node))) continue;
    const at = boxOf(node.getBoundingClientRect());
    const covers = (at.width * at.height) / (width * height);
    if (covers < 0.006 || covers > 0.62 || !sees(view, at)) continue;
    const style = styleOf(node);
    const coloured = !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(style.backgroundColor);
    if ((!coloured && style.backgroundImage === "none") || style.transform !== "none") continue;
    planes.push({ node, at, opacity: Number(style.opacity), page: inPage(node) });
  }

  const drawings = [...view.document.body.querySelectorAll("svg")]
    .map((node) => ({ node, at: boxOf(node.getBoundingClientRect()), page: inPage(node) }))
    .filter(({ at }) => at.width * at.height > 2400 && sees(view, at))
    .slice(0, most.drawings);

  /** Something that stands over its middle hides it, and a list that is scrolled hides its rows. */
  const uncovered = (one: Element, { x, y, width: wide, height: high }: Box) => {
    const over = view.document.elementFromPoint(x + wide / 2, y + high / 2);
    return Boolean(
      over && (one.contains(over) || over.contains(one)) && over !== view.document.body,
    );
  };
  const controls = [
    ...view.document.body.querySelectorAll(
      "a[href], button, input, select, textarea, [role=button], [role=radio], [role=tab], [role=switch], [role=combobox]",
    ),
  ]
    .map((one) => ({ one, at: boxOf(one.getBoundingClientRect()) }))
    .filter(({ one, at }) => at.width > 8 && at.height > 8 && sees(view, at) && uncovered(one, at))
    .map(({ at }) => at)
    .slice(0, most.controls);

  return { width, height, words: [...words.values()], planes, drawings, controls, page };
}

/** Later at the right and further down, as one reads. */
const turn = ({ at }: { at: Box }, scene: Scene, over: number) =>
  ((at.x / scene.width) * 0.35 + (Math.max(0, at.y) / scene.height) * 0.65) * over;

function fromEdge(node: Element, at: Box, opacity: number, delay: number, duration: number) {
  // What is wide comes from the left, and what is high from above. The edge from which it comes stays.
  const wide = at.width > at.height;
  const side = wide ? "X" : "Y";
  return node.animate(
    [
      { opacity: 0, transform: `translate${side}(-50%) scale${side}(0)` },
      { opacity, offset: 0.12 },
      { opacity, transform: `translate${side}(0) scale${side}(1)` },
    ],
    { delay, duration, easing: soft, fill: "backwards" },
  );
}
const rise = (node: Element, opacity: number, delay: number, duration = 420, by = 14) =>
  node.animate(
    [
      { opacity: 0, transform: `translateY(${by}px)` },
      { opacity, transform: "translateY(0)" },
    ],
    { delay, duration, easing: soft, fill: "backwards" },
  );
/** Drawings grow from their base. */
const grow = (node: Element, delay: number) =>
  node.animate(
    [
      { opacity: 0, transform: "translateY(50%) scaleY(0)" },
      { opacity: 1, transform: "translateY(0) scaleY(1)" },
    ],
    { delay, duration: 720, easing: soft, fill: "backwards" },
  );

/** The frame comes first, and then the page that stands in it. Times are in milliseconds. */
export function compose(scene: Scene, { frame, page }: { frame: number; page: number }) {
  const moves: Animation[] = [];
  const start = (one: { page: boolean }) => (one.page ? page : frame);
  if (scene.page)
    moves.push(
      scene.page.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: page - 60,
        duration: 120,
        fill: "backwards",
      }),
    );
  for (const one of scene.planes)
    moves.push(
      fromEdge(
        one.node,
        one.at,
        one.opacity,
        start(one) + turn(one, scene, one.page ? 420 : 160),
        620,
      ),
    );
  for (const one of scene.drawings)
    moves.push(grow(one.node, start(one) + 260 + turn(one, scene, 420)));
  for (const one of scene.words.slice(0, most.words * 2))
    moves.push(
      rise(one.node, one.opacity, start(one) + 240 + turn(one, scene, one.page ? 760 : 260)),
    );
  return moves;
}

/** The place that a word has to be moved to for its letters to stand where other letters are. */
function onto(word: Word, other: Box) {
  const scale = Math.max(0.12, Math.min(9, other.height / word.at.height));
  const middle = {
    x: word.box.x + word.box.width / 2,
    y: word.box.y + word.box.height / 2,
  };
  const x = other.x - middle.x - scale * (word.at.x - middle.x);
  const y = other.y - middle.y - scale * (word.at.y - middle.y);
  return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`;
}

/**
 * One style gives way to another: the same words go from where they were to where they are now, and what
 * they stand on changes under them. The two applications lie exactly over each other.
 */
export function change(old: Scene, next: Scene, duration = 900) {
  const moves: Animation[] = [];
  const left = new Map<string, Word[]>();
  for (const one of old.words) left.set(one.says, [...(left.get(one.says) ?? []), one]);
  const pairs: [Word, Word][] = [];
  const met = new Set<Word>();
  for (const one of next.words) {
    const other = left.get(one.says)?.shift();
    if (!other || pairs.length >= most.words) continue;
    pairs.push([other, one]);
    met.add(other).add(one);
  }

  for (const one of next.planes)
    moves.push(fromEdge(one.node, one.at, one.opacity, turn(one, next, 260), duration * 0.62));
  for (const one of next.drawings)
    moves.push(grow(one.node, duration * 0.4 + turn(one, next, 200)));
  for (const [from, to] of pairs) {
    const timing = { delay: turn(from, old, 140), duration, easing: across, fill: "both" as const };
    const still = "translate(0px, 0px) scale(1)";
    // Both go the same way at the same time, while the new application is blended in over the old one.
    moves.push(
      from.node.animate([{ transform: still }, { transform: onto(from, to.at) }], timing),
      to.node.animate([{ transform: onto(to, from.at) }, { transform: still }], timing),
    );
  }
  for (const one of next.words)
    if (!met.has(one))
      moves.push(rise(one.node, one.opacity, duration * 0.55 + turn(one, next, 260), 380, 10));
  return moves;
}
