/** What runs in a page, and so knows nothing of the rest of the command. */

export interface PageCount {
  links: string[];
  fields: string[];
  buttons: string[];
  headings: string[];
  /** Every line of words. A comparison looks for those that hold no number, and looks among all of them. */
  texts: string[];
}

/** What a person can follow, fill in, press and read there. */
export function countPage(): PageCount {
  const shown = (one: Element) =>
    one.checkVisibility({ visibilityProperty: true, opacityProperty: false });
  /** The words of each part of it with a space between, as "Late 2" for a word and a number side by side. */
  const text = (one: Element | null | undefined) => {
    const parts: string[] = [];
    const walk = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) parts.push(node.nodeValue ?? "");
      else if (!(node instanceof Element) || !node.matches("style, script, [aria-hidden=true]"))
        node.childNodes.forEach(walk);
    };
    one?.childNodes.forEach(walk);
    return parts.join(" ").replace(/\s+/g, " ").trim();
  };
  const name = (one: Element) => {
    const by = one.getAttribute("aria-labelledby");
    const labels = (one as HTMLInputElement).labels;
    return (
      one.getAttribute("aria-label")?.trim() ||
      (by
        ? by
            .split(" ")
            .map((id) => text(document.getElementById(id)))
            .join(" ")
            .trim()
        : "") ||
      (labels?.length ? text(labels[0]) : "") ||
      (one.matches("input, select, textarea") ? one.getAttribute("placeholder") : text(one)) ||
      one.getAttribute("title") ||
      text(one.querySelector("title")) ||
      one.querySelector("img[alt]")?.getAttribute("alt") ||
      one.getAttribute("name") ||
      "without a name"
    );
  };
  const all = (selector: string) =>
    [...document.querySelectorAll(selector)].filter(
      // Behind some selects and switches lies an input that is only there for the form.
      (one) => shown(one) && !(one.matches("input") && one.closest("[aria-hidden=true]")),
    );
  const field =
    "input:not([type=hidden], [type=submit], [type=button]), select, textarea, [role=combobox], [role=switch], [role=checkbox], [role=radio], [role=slider], [role=spinbutton], [contenteditable=true]";
  return {
    links: all("a[href]").map(
      (one) =>
        `${name(one)} → ${new URL((one as HTMLAnchorElement).href).pathname}${new URL((one as HTMLAnchorElement).href).search}`,
    ),
    fields: all(field).map(name),
    buttons: all(
      "button, [role=button], [role=tab], [role=menuitem], input[type=submit], input[type=button]",
    )
      .filter((one) => !one.matches(field))
      .map(name),
    headings: all("h1, h2, h3, h4, [role=heading]").map(text),
    texts: [
      ...new Set(
        all("body *:not(script, style)")
          .flatMap((one) => [...one.childNodes])
          .filter((node) => node.nodeType === Node.TEXT_NODE)
          .map((node) => (node.nodeValue ?? "").replace(/\s+/g, " ").trim())
          .filter((line) => /\p{L}{2}/u.test(line)),
      ),
    ],
  };
}

/**
 * Words that lie on other words, words that are cut off without a sign of it, and buttons on buttons. Nothing goes past the window
 * then, and no rule for accessibility is broken. What stays in place while the page scrolls under it is left
 * out, and so is what can be scrolled into view.
 */
export function faultsOfPage(): string[] {
  const seen: { one: HTMLElement; lines: DOMRect[]; words: string }[] = [];
  const found: string[] = [];
  if (document.documentElement.scrollWidth > innerWidth + 1)
    found.push(
      `the page scrolls sideways by ${document.documentElement.scrollWidth - innerWidth}px`,
    );
  for (const one of document.querySelectorAll<HTMLElement>("body *")) {
    const own = [...one.childNodes].filter((node) => node.nodeType === 3 && node.nodeValue?.trim());
    if (own.length === 0 || one.closest("svg, script, style, [aria-hidden=true]")) continue;
    if (!one.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const range = document.createRange();
    range.setStartBefore(own[0] as Node);
    range.setEndAfter(own.at(-1) as Node);
    const words = (one.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 32);
    let { left, top, right, bottom } = range.getBoundingClientRect();
    // The box of a line has room over and under its letters, and large type shares that room.
    const letters = Number.parseFloat(getComputedStyle(one).fontSize) * 0.72;
    const drawn = [...range.getClientRects()];
    const room = Math.max(0, ((drawn[0]?.height ?? 0) - letters) / 2);
    top += room;
    bottom -= room;
    let stays = false;
    let cut = "";
    for (let up: HTMLElement | null = one; up; up = up.parentElement) {
      const style = getComputedStyle(up);
      stays ||= style.position === "fixed" || style.position === "sticky";
      if (up === document.body || up === document.documentElement) continue;
      if (style.overflow === "visible" && style.clipPath === "none") continue;
      const box = up.getBoundingClientRect();
      const told =
        style.textOverflow === "ellipsis" || !["none", ""].includes(style.webkitLineClamp ?? "");
      const hides = (way: string) => way === "hidden" || way === "clip";
      const isUnseen = box.width <= 2 || box.height <= 2 || style.clipPath !== "none";
      if (!isUnseen && !told && right - left > 0) {
        if (hides(style.overflowX) && (right > box.right + 2 || left < box.left - 2))
          cut = "at its side";
        else if (hides(style.overflowY) && (bottom > box.bottom + 2 || top < box.top - 2))
          cut = "at its height";
      }
      [left, top] = [Math.max(left, box.left), Math.max(top, box.top)];
      [right, bottom] = [Math.min(right, box.right), Math.min(bottom, box.bottom)];
    }
    if (right - left < 4 || bottom - top < 4) continue;
    if (cut) found.push(`"${words}" is cut ${cut}`);
    // A sentence that runs on in the next line lies on nothing that stands beside its first line.
    const lines = drawn.flatMap((line) => {
      const [x, y] = [Math.max(left, line.left), Math.max(top, line.top + room)];
      const wide = Math.min(right, line.right) - x;
      const high = Math.min(bottom, line.bottom - room) - y;
      return wide > 0 && high > 0 ? [new DOMRect(x, y, wide, high)] : [];
    });
    if (!stays) seen.push({ one, lines, words });
  }
  /** A menu lies over the page on purpose: its own ground is between its words and those under it. */
  const isCovered = (one: Element, other: Element, x: number, y: number) => {
    const stack = document.elementsFromPoint(x, y);
    const [a, b] = [stack.indexOf(one), stack.indexOf(other)];
    if (a < 0 && b < 0) return stack.length > 0;
    // Only the one in front is hit when the other one does not take the pointer.
    const front = b < 0 || (a >= 0 && a < b) ? one : other;
    const back = front === one ? other : one;
    return stack.slice(stack.indexOf(front)).some((layer) => {
      if (layer.contains(back)) return false;
      const { backgroundColor, backgroundImage } = getComputedStyle(layer);
      return (
        backgroundImage !== "none" || !/^transparent$|[,/] ?0(\.\d+)?\)$/.test(backgroundColor)
      );
    });
  };
  seen.forEach(({ one, lines, words }, index) => {
    for (const other of seen.slice(index + 1)) {
      const isOn = lines.some((line) =>
        other.lines.some((under) => {
          const [x, y] = [Math.max(line.left, under.left), Math.max(line.top, under.top)];
          const wide = Math.min(line.right, under.right) - x;
          const high = Math.min(line.bottom, under.bottom) - y;
          return wide > 4 && high > 6 && !isCovered(one, other.one, x + wide / 2, y + high / 2);
        }),
      );
      if (isOn && !one.contains(other.one) && !other.one.contains(one))
        found.push(`"${words}" lies on "${other.words}"`);
    }
  });
  // Two things to press can lie on each other where no words do, such as two signs.
  const pressed = [...document.querySelectorAll<HTMLElement>("a[href], button, [role=button]")]
    .filter((one) => one.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
    .map((one) => {
      const over = one.closest(
        "[role=menu], [role=listbox], [role=dialog], [role=alertdialog], [data-side]",
      );
      let fixed: HTMLElement | null = one;
      while (fixed && !/fixed|sticky/.test(getComputedStyle(fixed).position))
        fixed = fixed.parentElement;
      const name = one.getAttribute("aria-label") ?? one.textContent ?? "";
      return {
        one,
        over,
        fixed,
        box: one.getBoundingClientRect(),
        name: name.replace(/\s+/g, " ").trim().slice(0, 32),
      };
    })
    .filter(({ box }) => box.width > 4 && box.height > 4);
  pressed.forEach((first, index) => {
    for (const other of pressed.slice(index + 1)) {
      if (first.over !== other.over || first.fixed !== other.fixed) continue;
      if (first.one.contains(other.one) || other.one.contains(first.one)) continue;
      const [a, b] = [first.box, other.box];
      const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      // The place to press may be larger than the thing, so the edges of two may meet.
      if (wide <= 4 || high <= 4) continue;
      if (wide * high > 0.2 * Math.min(a.width * a.height, b.width * b.height))
        found.push(`"${other.name}" lies on "${first.name}"`);
    }
  });
  return [...new Set(found)].slice(0, 8);
}
