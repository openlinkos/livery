import { type RefObject, useLayoutEffect, useRef } from "react";

/**
 * Makes one line as wide as the box around it, up to a share of the height of the window. Until it has run,
 * the size that the style sheet gives is a good guess.
 */
export function useFit<Line extends HTMLElement>(most = 0.4): RefObject<Line | null> {
  const ref = useRef<Line>(null);
  useLayoutEffect(() => {
    const line = ref.current;
    const box = line?.parentElement;
    if (!line || !box) return;
    const fit = () => {
      const { paddingLeft, paddingRight } = getComputedStyle(box);
      const room =
        box.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
      const size = Number.parseFloat(getComputedStyle(line).fontSize);
      const wanted = (size * room) / line.offsetWidth;
      line.style.fontSize = `${Math.floor(Math.min(wanted, window.innerHeight * most))}px`;
    };
    fit();
    void document.fonts?.ready.then(fit);
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, [most]);
  return ref;
}
