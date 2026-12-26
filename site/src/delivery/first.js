// Stands in the head of every page and runs before anything is drawn, so that a page is dark, compact
// or in another style from its first picture. The build makes it short and puts it there, and
// `server/nginx.conf` allows it by its hash. It knows of src/place.ts what it needs for that.
(() => {
  const root = document.documentElement;
  const page = document.querySelector('meta[name="looks"]');
  const looks = JSON.parse(page.content);
  const asked = Object.fromEntries(new URLSearchParams(location.search));
  const words = { mode: /^(light|dark)$/, density: /^compact$/, motion: /^(reduced|none)$/ };
  let view = asked;
  if (parent !== window) {
    const around = parent.document.documentElement;
    view = { direction: around.dir, ...around.dataset, ...asked };
  } else if (!/[?&](style|mode|density|language|direction|motion)=/.test(location.search)) {
    try {
      view = JSON.parse(localStorage.getItem("livery-view")) ?? {};
    } catch {}
  }
  for (const key in words) if (words[key].test(view[key])) root.dataset[key] = view[key];
  if (!root.dataset.motion && matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.dataset.motion = "reduced";
  }
  if (view.direction === "rtl") root.dir = "rtl";
  // The page about a style wears that one, whatever was chosen.
  const { usual, own } = page.dataset;
  const look = own === undefined && view.style in looks ? view.style : usual;
  root.dataset.look = look;
  // What somebody does now waits for the application, which does it again in this order, see
  // handover.ts. React must not see it before, or it would be done twice. What the browser can do by
  // itself, it does: it ticks a box, writes a letter, opens a list and follows a link. The links in a
  // screen are addresses of its product, and lead nowhere here.
  const isScreen = /^(\/still)?\/pages\/[^/]+\/./.test(location.pathname);
  const held = [];
  const hold = (event) => {
    const { type, target } = event;
    const control =
      target.closest?.("a[href],button,summary,label,input,select,textarea,[role],[tabindex]") ??
      target;
    const { localName: tag, value, checked, selectionStart: from, selectionEnd: to } = control;
    if (tag === "a") {
      const isLost = isScreen && /^\/(?!pages\/)/.test(control.getAttribute("href"));
      if (!isLost || event.ctrlKey || event.metaKey || event.shiftKey) return;
    }
    if (tag === "summary") return;
    const said = { event, control, value, checked, from, to };
    if (/^(focus|select)/.test(type)) return void held.push(said);
    event.stopImmediatePropagation();
    // The browser goes on and presses the control itself.
    if (type === "click" && tag === "label" && control.control) return;
    if (/^(click|beforeinput|submit)$/.test(type) && !/^(input|select|textarea)$/.test(tag)) {
      event.preventDefault();
    }
    held.push(said);
  };
  const wait = new AbortController();
  const { signal } = wait;
  const presses = "pointerdown mousedown pointerup mouseup click keydown keyup";
  const changes = "focusin focusout select beforeinput input change compositionend submit";
  for (const type of `${presses} ${changes}`.split(" ")) {
    addEventListener(type, hold, { capture: true, signal });
  }
  const release = ({ detail }) => {
    wait.abort();
    detail.push(...held);
  };
  addEventListener("livery-alive", release, { signal });
  // The two fonts of the look that is worn. They are not in the HTML, which knows only the usual one:
  // whoever has chosen another would fetch those for nothing.
  for (const href of JSON.parse(page.dataset.fonts)[look] ?? []) {
    const font = document.createElement("link");
    const about = { rel: "preload", as: "font", type: "font/woff2", crossOrigin: "" };
    document.head.append(Object.assign(font, about, { href }));
  }
  // The HTML names the sheet that it needs itself. The application waits for all of it, and so it is
  // asked for now. Another look takes the place of the first.
  const isUsual = look === usual;
  const sheet = document.createElement("link");
  if (isUsual) Object.assign(sheet, { rel: "preload", as: "style", fetchPriority: "low" });
  else sheet.rel = "stylesheet";
  sheet.href = looks[look];
  if (!isUsual) {
    sheet.dataset.look = look;
    sheet.setAttribute("blocking", "render");
  }
  document.head.append(sheet);
  if (isUsual) return;
  new MutationObserver((_, watcher) => {
    const first = document.querySelector(`link[data-look]:not([data-look="${look}"])`);
    if (!first) return;
    first.remove();
    watcher.disconnect();
  }).observe(document.head, { childList: true });
})();
