import "@openlinkos/livery/base.css";
import "./frame/frame.css";
import { show } from "./App.tsx";
import { placeOf, usualFor } from "./place.ts";
import { load } from "./routes.ts";
import { ready, readyIcons, wear } from "./styles.ts";

// A deployment takes the files of the last one away. A page that is still open then asks for a part
// that is gone, and gets the new version by loading itself. Once, or it would never stop.
addEventListener("vite:preloadError", (event) => {
  const key = "livery-loaded-again";
  if (Date.now() - Number(sessionStorage.getItem(key)) < 10_000) return;
  sessionStorage.setItem(key, String(Date.now()));
  event.preventDefault();
  location.reload();
});

async function start(): Promise<void> {
  const place = placeOf(location);
  const { documentElement: root } = document;
  // The built site has done this already, see delivery/first.js. The development server has not.
  if (place.view.mode !== "auto") root.dataset.mode = place.view.mode;
  await Promise.all([
    // Without its style the page is plain, and it is there.
    ready(place.view.style).catch(() => {}),
    // The HTML has the icons of this one.
    readyIcons(usualFor(place.path).style).catch(() => {}),
    load(place.path, place.view.language),
  ]);
  wear(place.view.style);
  show(place);
}
void start();
