import { type RefCallback, useCallback, useState } from "react";

export interface Size {
  readonly width: number;
  readonly height: number;
  /** Of the text in it, to know how much of it fits. */
  readonly fontSize: number;
}

/**
 * How large an element is, before the first picture is drawn and at every change. Undefined until
 * it is there, and while it is hidden.
 */
export function useSize(): readonly [RefCallback<Element>, Size | undefined] {
  const [size, setSize] = useState<Size>();
  const ref = useCallback((element: Element) => {
    const update = () => {
      const { clientWidth: width, clientHeight: height } = element;
      if (width === 0 || height === 0) return;
      const fontSize = Number.parseFloat(getComputedStyle(element).fontSize);
      setSize((now) =>
        now?.width === width && now.height === height && now.fontSize === fontSize
          ? now
          : { width, height, fontSize },
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size];
}
