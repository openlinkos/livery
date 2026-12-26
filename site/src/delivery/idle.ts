/**
 * Calls when the page has loaded and the browser has nothing else to do. Returns what ends the wait.
 */
export function whenIdle(then: () => void): () => void {
  let stop = () => {};
  const wait = () => {
    // Safari has no way to ask.
    if (typeof requestIdleCallback === "undefined") {
      const timer = setTimeout(then, 200);
      stop = () => clearTimeout(timer);
    } else {
      const idle = requestIdleCallback(then);
      stop = () => cancelIdleCallback(idle);
    }
  };
  if (document.readyState === "complete") wait();
  else {
    addEventListener("load", wait, { once: true });
    stop = () => removeEventListener("load", wait);
  }
  return () => stop();
}
