import { corner, tell } from "./browser.ts";

async function moveTo(x: number, y: number): Promise<void> {
  const from = corner();
  await tell("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x + x, y: from.y + y });
}

/** The middle of what the window shows of an element. */
function middleOf(element: Element): readonly [x: number, y: number] | undefined {
  for (const { left, top, right, bottom } of element.getClientRects()) {
    const [x1, x2] = [Math.max(left, 0), Math.min(right, window.innerWidth)];
    const [y1, y2] = [Math.max(top, 0), Math.min(bottom, window.innerHeight)];
    if (x2 - x1 >= 1 && y2 - y1 >= 1) return [(x1 + x2) / 2, (y1 + y2) / 2];
  }
  return undefined;
}

/** Puts the pointer on an element, where a person would. Nothing may lie over it. */
export async function pointAt(element: Element): Promise<void> {
  element.scrollIntoView({ block: "nearest", inline: "nearest" });
  const middle = middleOf(element);
  if (!middle) throw new Error(`nobody can point at ${element.outerHTML.slice(0, 80)}`);
  const hit = document.elementFromPoint(...middle);
  if (!hit || !(element.contains(hit) || hit.contains(element))) {
    throw new Error(
      `${hit?.outerHTML.slice(0, 80)} lies over ${element.outerHTML.slice(0, 80)}, so nobody can point at it`,
    );
  }
  await moveTo(...middle);
}

/** Takes the pointer to the corner of the window, where nothing is. */
export const pointAway = (): Promise<void> => moveTo(0, 0);
