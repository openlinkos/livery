import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { type HTMLAttributes, type ReactElement, useLayoutEffect, useRef } from "react";
import { join } from "../lib/join";

const chosen =
  '[aria-current="page"], [aria-selected="true"], [aria-checked="true"], [data-checked]';

export interface GlideProps extends HTMLAttributes<HTMLElement> {
  render?: ReactElement<Record<string, unknown>>;
}

/**
 * A row or a column of choices with one mark behind the chosen one. The mark slides to the next choice,
 * and it can be sent elsewhere halfway.
 */
export function Glide({ render, className, children, ...rest }: GlideProps) {
  const box = useRef<HTMLElement>(null);
  const mark = useRef<HTMLElement>(null);
  const placed = useRef(false);
  const last = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const row = box.current;
    const under = mark.current;
    if (!row || !under) return;
    const place = () => {
      const on = [...row.querySelectorAll<HTMLElement>(chosen)].find((one) => one.offsetWidth > 0);
      if (!on) {
        under.style.opacity = "0";
        placed.current = false;
        return;
      }
      under.style.transition = placed.current ? "" : "none";
      under.style.opacity = "1";
      under.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
      under.style.width = `${on.offsetWidth}px`;
      under.style.height = `${on.offsetHeight}px`;
      if (!placed.current) {
        void under.offsetWidth;
        under.style.transition = "";
        placed.current = true;
      }
      // On a narrow screen the row goes on past its edge, and the chosen one is brought into view.
      const rail = [row, row.parentElement].find(
        (one) => one && one.scrollWidth > one.clientWidth + 1,
      );
      if (rail && last.current !== on)
        rail.scrollLeft = on.offsetLeft - (rail.clientWidth - on.offsetWidth) / 2;
      last.current = on;
    };
    place();
    const size = new ResizeObserver(place);
    size.observe(row);
    // The chosen one is marked by an attribute, which can change without this component being drawn again.
    const change = new MutationObserver(place);
    change.observe(row, {
      subtree: true,
      attributeFilter: ["aria-current", "aria-selected", "aria-checked"],
    });
    return () => {
      size.disconnect();
      change.disconnect();
    };
  });
  return useRender({
    render: render ?? <div />,
    ref: box,
    props: mergeProps<"div">(rest as never, {
      className: join("ledger-glide", className),
      children: (
        <>
          <i className="ledger-glide-mark" ref={mark} aria-hidden="true" />
          {children}
        </>
      ),
    }),
  });
}
