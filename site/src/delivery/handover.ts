/** Something that a person has done before the application was there. `first.js` notes it. */
interface Held {
  readonly event: Event;
  /** The control that it was done to: the button, and not the icon in it. */
  readonly control: HTMLElement;
  /** What stood in the control then. */
  readonly value?: string;
  readonly checked?: boolean;
  /** The part of the text that was chosen. It is empty where only the caret stood. */
  readonly from?: number | null;
  readonly to?: number | null;
}

type Field = HTMLInputElement | HTMLTextAreaElement;

const isBox = (control: Element): control is HTMLInputElement =>
  control instanceof HTMLInputElement && /^(checkbox|radio)$/.test(control.type);
/** Something to write in. */
const isField = (control: Element): control is Field =>
  control instanceof HTMLTextAreaElement ||
  (control instanceof HTMLInputElement && !/^(checkbox|radio|file)$/.test(control.type));

/** What somebody reads or hears who looks for a control. */
const nameOf = (control: HTMLElement) =>
  [
    control.getAttribute("role"),
    control.getAttribute("type"),
    control.getAttribute("aria-label") ??
      (control.closest("label") ?? control).textContent ??
      control.getAttribute("name"),
  ].join();

/** The one that stands there now, when React has made a control anew. */
function present(control: HTMLElement): HTMLElement | undefined {
  if (control.isConnected) return control;
  const name = nameOf(control);
  const alike = [...document.querySelectorAll<HTMLElement>(control.localName)];
  const [twin, ...more] = alike.filter((one) => nameOf(one) === name);
  // Rather nothing than something that nobody has pressed.
  return more.length === 0 ? twin : undefined;
}

/**
 * Says what stands in a field as if it had just been written. React hears of it only when it is not
 * what it has seen last, and it sees what is written through the property that it puts on the element.
 */
function write(field: Field, value: string, event?: Event): void {
  const { prototype } =
    field instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  field.value = `${value} `;
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(field, value);
  // Without the kind of input it would be what the browser has filled in, and open no list.
  const typed = new InputEvent("input", { bubbles: true, inputType: "insertText" });
  field.dispatchEvent(event instanceof InputEvent ? again(event) : typed);
}

/**
 * Does it again, to the control or to what has the focus `instead`. It is false when the application
 * has answered, and the browser is not to.
 */
function repeat({ event, control, value = "", checked = false }: Held, instead?: Element): boolean {
  const { type, target } = event;
  if (instead) return instead.dispatchEvent(again(event));
  const now = present(control);
  if (!now) return true;
  switch (type) {
    case "input":
    case "compositionend":
      if (isField(now)) write(now, value, event);
      return true;
    case "change":
      if (isBox(now)) {
        now.checked = !checked;
        now.click();
      } else if (!isField(now)) {
        if (now instanceof HTMLSelectElement) now.value = value;
        now.dispatchEvent(new Event("change", { bubbles: true }));
      }
      return true;
    case "beforeinput":
      if (isField(now)) return true;
      break;
    case "click":
      // The box is ticked, and the window for a file has been open.
      if (now instanceof HTMLInputElement && !isField(now)) return true;
  }
  const at = target instanceof Element && target.isConnected ? target : now;
  return at.dispatchEvent(again(event));
}

/**
 * A press comes without the pointer that has made it, as from a screen reader. Whoever waits for the
 * pointer to go down first would not believe it otherwise.
 */
function again(event: Event): Event {
  if (!(event instanceof MouseEvent)) {
    return Reflect.construct(event.constructor, [event.type, event]) as Event;
  }
  const { bubbles, cancelable, composed, ctrlKey, metaKey, shiftKey, altKey } = event;
  const keys = { ctrlKey, metaKey, shiftKey, altKey };
  return new MouseEvent(event.type, { bubbles, cancelable, composed, ...keys });
}

/** Whether Enter or Space has made this click. */
const isByKey = (event: Event) => event instanceof MouseEvent && event.detail === 0;

/** Chooses in the field that has the focus what was chosen there, or puts the caret where it was. */
function chooseAgain(held: readonly Held[], composed: Field | undefined): void {
  const field = document.activeElement;
  if (!field || !isField(field) || field === composed) return;
  const { value, from, to } = held.findLast(({ control }) => control === field) ?? {};
  if (value !== field.value || typeof from !== "number" || typeof to !== "number") return;
  if (field.selectionStart !== from || field.selectionEnd !== to) field.setSelectionRange(from, to);
}

/** The field in which somebody is writing a word with an input method, which must not be disturbed. */
function composedNow(held: readonly Held[]): Field | undefined {
  const last = held.findLast(({ event }) => /^(input|compositionend)$/.test(event.type));
  const { event, control } = last ?? {};
  const isOpen = event instanceof InputEvent && event.isComposing;
  return isOpen && control && isField(control) && control.isConnected ? control : undefined;
}

/**
 * Ends the wait that `first.js` has begun, and does everything that somebody has done until now, in
 * its order. The browser has done its own part already: the box is ticked and the text is written. What
 * is missing is that the application knows.
 */
export async function handOver(): Promise<void> {
  const held: Held[] = [];
  dispatchEvent(new CustomEvent("livery-alive", { detail: held }));
  const composed = composedNow(held);
  composed?.addEventListener("compositionend", () => write(composed, composed.value), {
    once: true,
  });

  // React writes the first text of a field anew, and then nothing is chosen in it any more.
  chooseAgain(held, composed);
  let isAnswered = false;
  let last = document.activeElement;
  let focus: Element | undefined;
  for (const one of held) {
    // React answers each before the next, and nothing that a person does now comes in between.
    await Promise.resolve();
    const { type } = one.event;
    // An arrow leads to the next tab, and what was pressed after it was meant for that one.
    const { activeElement } = document;
    if (activeElement && activeElement !== last) focus = last = activeElement;
    if (/^(pointerdown|mousedown|keydown)$/.test(type)) isAnswered = false;
    if (/^(pointerdown|mousedown|focusin)$/.test(type)) focus = undefined;
    // Without the pointer that has made it a press is complete, see `again`.
    if (/^(pointer|mouse|select)/.test(type)) continue;
    if (one.control === composed && /^(input|compositionend)$/.test(type)) continue;
    // What the browser makes of a key, unless the application has made something else of it: Enter
    // presses a button, and an arrow moves a slider.
    if (isAnswered && /^(click|beforeinput|input|change)$/.test(type)) continue;
    const isKey = /^(key.*|beforeinput)$/.test(type) || (type === "click" && isByKey(one.event));
    const isLeft = repeat(one, isKey ? focus : undefined);
    if (type.startsWith("key") && !isLeft) isAnswered = true;
  }
  // Writing takes the caret to the end.
  const isWritten = ({ control, event }: Held) =>
    control === document.activeElement && /^(input|compositionend)$/.test(event.type);
  if (held.some(isWritten)) chooseAgain(held, composed);
}
