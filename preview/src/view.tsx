import { currentAddress, go, startAt } from "@openlinkos/livery-example";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { styles } from "./styles";

/** The example application in one style, alone in its window: /view/<style>/<address>. */
const id = window.location.pathname.split("/")[2] ?? "";
const style = styles.find((one) => one.id === id);
const root = document.getElementById("root");
startAt(`/view/${id}`);

if (style && root) {
  const { App } = await style.load();
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

// The stage around it says where to go, and hears where it is.
if (window.parent !== window) {
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin || typeof event.data?.go !== "string") return;
    go(event.data.go);
  });
  let told = "";
  const tell = () => {
    const at = currentAddress();
    if (at !== told) window.parent.postMessage({ at }, window.location.origin);
    told = at;
    requestAnimationFrame(tell);
  };
  tell();
}
