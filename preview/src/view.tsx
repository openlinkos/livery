import { go, languageTag, startAt, useAddress } from "@openlinkos/livery-example";
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { holdScrolling, passScrollingOn, rest, wake } from "./held";
import { styles } from "./styles";

/** The example application in one style, alone in its window: /view/<style>/<address>. */
const id = window.location.pathname.split("/")[2] ?? "";
const style = styles.find((one) => one.id === id);
const root = document.getElementById("root");
const framed = window.parent !== window;
startAt(`/view/${id}`);
document.documentElement.lang = languageTag;

/** Tells the page around it where the application is. */
function Told() {
  const { address } = useAddress();
  useEffect(() => window.parent.postMessage({ at: address }, window.location.origin), [address]);
  return null;
}

if (style && root) {
  const { App } = await style.load();
  createRoot(root).render(
    <StrictMode>
      <App />
      {framed && <Told />}
    </StrictMode>,
  );
}

/**
 * What the page around it can ask for:
 * - `go`: another address
 * - `hold`: the wheel and the finger move the page around it, until somebody uses the application
 * - `rest`: nothing in it moves, because nobody sees it
 */
if (framed) {
  passScrollingOn();
  window.addEventListener("message", ({ origin, data }) => {
    if (origin !== window.location.origin || typeof data !== "object" || !data) return;
    if (typeof data.go === "string") go(data.go);
    if (typeof data.hold === "boolean") holdScrolling(data.hold);
    if (typeof data.rest === "boolean") data.rest ? rest() : wake();
  });
}
