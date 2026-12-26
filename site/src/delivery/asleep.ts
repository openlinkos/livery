import type { View } from "../place.ts";

// The script of a screen that stands in a page. Its HTML and its sheet show all there is to see, so
// the application, which would be a second one in the same window, only starts when somebody points at
// the screen or goes into it with the keyboard, or when the page around it says something that HTML
// cannot follow. The page then has long been drawn, and most of the files are here already.
//
// It imports nothing. Whatever it shared with the application would come with it.

const { documentElement: root } = document;
const looks = JSON.parse(
  document.querySelector<HTMLMetaElement>('meta[name="looks"]')?.content ?? "{}",
) as Readonly<Record<string, string>>;
const application = document.querySelector<HTMLScriptElement>("script[data-wakes]")?.dataset.wakes;

let isAwake = false;
function wake(): void {
  if (isAwake || !application) return;
  isAwake = true;
  void import(/* @vite-ignore */ application);
}

for (const type of ["pointerover", "focusin"]) {
  addEventListener(type, wake, { once: true, passive: true });
}

/**
 * Wakes a screen that nobody has touched, so it does not take the focus from the page around it, as a
 * dialog does otherwise.
 */
function wakeQuietly(): void {
  const { focus } = HTMLElement.prototype;
  HTMLElement.prototype.focus = () => {};
  const end = () => setTimeout(() => Object.assign(HTMLElement.prototype, { focus }), 500);
  addEventListener("livery-alive", end, { once: true });
  wake();
}
/** On a phone a table whose columns do not fit is a list, and only its script can tell that they do not. */
const isCutOff = () =>
  [...document.querySelectorAll('[data-livery="table.scroll"]')].some(
    ({ clientWidth, scrollWidth }) => clientWidth < 640 && scrollWidth > clientWidth,
  );
// What a screen has opened is there from the beginning as well.
if (new URLSearchParams(location.search).has("awake") || isCutOff()) wakeQuietly();

/** Puts on the sheet of another look, and takes the last one off when it is here. */
function wear(look: string): void {
  const href = looks[look];
  if (look === root.dataset.look || !href) return;
  root.dataset.look = look;
  const sheet = Object.assign(document.createElement("link"), { rel: "stylesheet", href });
  sheet.dataset.look = look;
  sheet.addEventListener("load", () => {
    for (const other of document.querySelectorAll<HTMLLinkElement>("link[data-look]")) {
      if (other !== sheet) other.remove();
    }
  });
  document.head.append(sheet);
}

/** Looks as the page around it asks. The attributes and the sheet are enough for most of it. */
function follow(view: View): void {
  // For the application, which begins with what the address says.
  history.replaceState(null, "", `${location.pathname}?${new URLSearchParams({ ...view })}`);
  if (view.language !== root.lang) {
    wake();
    return;
  }
  if (view.mode === "auto") delete root.dataset.mode;
  else root.dataset.mode = view.mode;
  root.dataset.density = view.density;
  root.dataset.motion = view.motion;
  root.dir = view.direction;
  wear(view.style);
}
let last: MessageEvent | undefined;
function listen(message: MessageEvent): void {
  const { origin, source, data } = message;
  if (origin !== location.origin || source !== window.parent) return;
  last = message;
  if (!isAwake) follow(data as View);
}
addEventListener("message", listen);

// The application listens from this moment on. What has been said while it was loading, it has missed.
const handOver = () => {
  removeEventListener("message", listen);
  if (!last) return;
  const { origin, source, data } = last;
  queueMicrotask(() => dispatchEvent(new MessageEvent("message", { origin, source, data })));
};
addEventListener("livery-alive", handOver, { once: true });
