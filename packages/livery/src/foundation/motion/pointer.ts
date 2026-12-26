import { nearest, points, presses } from "./parts.ts";
import { isMover, type Mover, whenDone } from "./running.ts";
import { motionNow } from "./setting.ts";

// CSS knows that a pointer is over something, and not where. It knows that something is pressed,
// and forgets it as soon as the finger is lifted, which can be before anything was seen.

const variables = ["--livery-pointer-x", "--livery-pointer-y"] as const;
const isOff = "[data-disabled], [data-busy], [data-readonly], :disabled, [aria-disabled=true]";

function write(part: Mover, box: DOMRect, x: number, y: number): void {
  if (box.width === 0 || box.height === 0) return;
  const share = (value: number) =>
    String(Math.min(1, Math.max(0, Math.round(value * 1000) / 1000)));
  part.style.setProperty(variables[0], share((x - box.left) / box.width));
  part.style.setProperty(variables[1], share((y - box.top) / box.height));
}

/** Says where the pointer is in what it is over, and what is pressed. */
export function followPointer(): () => void {
  let over: Mover | undefined;
  let pressed: Mover | undefined;
  let latest: PointerEvent | undefined;
  let frame = 0;

  const forget = (part: Mover) =>
    whenDone(
      () => part,
      () => {
        if (part === over || part === pressed) return;
        for (const name of variables) part.style.removeProperty(name);
      },
    );
  const draw = () => {
    frame = 0;
    if (!latest) return;
    const { target, clientX, clientY } = latest;
    const found = target instanceof Element ? nearest(points, target) : null;
    const next = isMover(found) ? found : undefined;
    const before = over;
    over = next;
    // Read before anything is written, so that the browser lays out the page once.
    const box = next?.getBoundingClientRect();
    if (before && before !== next) forget(before);
    if (next && box) write(next, box, clientX, clientY);
  };
  const onMove = (event: PointerEvent) => {
    if (motionNow() !== "full") return;
    latest = event;
    frame ||= requestAnimationFrame(draw);
  };

  const press = (target: EventTarget | null, at?: PointerEvent) => {
    if (motionNow() !== "full" || !(target instanceof Element)) return;
    const part = nearest(presses, target);
    if (!isMover(part) || part.closest(isOff)) return;
    if (at) write(part, part.getBoundingClientRect(), at.clientX, at.clientY);
    else for (const name of variables) part.style.setProperty(name, "0.5");
    pressed = part;
    part.setAttribute("data-pressing", "");
  };
  const release = () => {
    const part = pressed;
    if (!part) return;
    pressed = undefined;
    whenDone(
      () => part,
      () => {
        if (part === pressed) return;
        part.removeAttribute("data-pressing");
        if (part !== over) forget(part);
      },
    );
  };
  const onDown = (event: PointerEvent) => {
    if (event.button === 0) press(event.target, event);
  };
  const onKeyDown = ({ key, repeat, target }: KeyboardEvent) => {
    if (repeat || !(key === "Enter" || key === " ")) return;
    // In a field these keys write. A button and a link are pressed with them.
    if (target instanceof Element && target.matches("input, textarea, [contenteditable]")) return;
    press(target);
  };

  const options = { capture: true, passive: true } as const;
  document.addEventListener("pointermove", onMove, options);
  document.addEventListener("pointerdown", onDown, options);
  document.addEventListener("pointerup", release, options);
  document.addEventListener("pointercancel", release, options);
  document.addEventListener("keydown", onKeyDown, options);
  document.addEventListener("keyup", release, options);
  window.addEventListener("blur", release);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("pointermove", onMove, options);
    document.removeEventListener("pointerdown", onDown, options);
    document.removeEventListener("pointerup", release, options);
    document.removeEventListener("pointercancel", release, options);
    document.removeEventListener("keydown", onKeyDown, options);
    document.removeEventListener("keyup", release, options);
    window.removeEventListener("blur", release);
  };
}
