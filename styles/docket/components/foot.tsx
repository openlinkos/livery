import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { type ReactNode, useEffect, useRef } from "react";
import { navigate } from "../lib/route";
import { IconButton } from "./button";

export interface FootProps {
  /** At the beginning: the search and the filters of a list, or the place in it and the way to the next. */
  children?: ReactNode;
  /**
   * What can be done, the main action last. It stands in the lower right corner of the window on every
   * page, so that the hand finds it without the eye.
   */
  answers?: ReactNode;
}

/** The bar at the foot. Everything that acts on the whole page is here and nowhere else. */
export function Foot({ children, answers }: FootProps) {
  return (
    <footer className="docket-foot" data-plane="frame">
      {children && <div className="docket-foot-place">{children}</div>}
      {answers && <div className="docket-foot-answers">{answers}</div>}
    </footer>
  );
}

export interface TurnProps {
  /** The addresses of the matters, in the order in which they are taken. */
  order: string[];
  /** The address of the open one. */
  current: string;
  /** The names of the two buttons. */
  previousLabel: string;
  nextLabel: string;
  /** The word between the place and the count, such as "of". */
  of: string;
  /** What a press does, when the matters have no address of their own. */
  onTurn?: (to: string) => void;
}

/** Goes to the matter before or after the open one: by its buttons, or with the keys J and K. */
export function Turn({ order, current, previousLabel, nextLabel, of, onTurn }: TurnProps) {
  const at = order.indexOf(current);
  const turn = (way: 1 | -1) => {
    const to = order[at + way];
    if (to === undefined) return;
    if (onTurn) onTurn(to);
    else navigate(to, way === 1 ? "next" : "previous");
  };
  const latest = useRef(turn);
  latest.current = turn;
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (
        (event.target as Element).closest?.("input, textarea, select, [role=dialog], [role=menu]")
      )
        return;
      if (event.key === "j") latest.current(1);
      else if (event.key === "k") latest.current(-1);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  if (at < 0) return null;
  return (
    <div className="docket-turn">
      <IconButton
        icon={CaretLeftIcon}
        label={previousLabel}
        disabled={at === 0}
        aria-keyshortcuts="K"
        onClick={() => turn(-1)}
      />
      <IconButton
        icon={CaretRightIcon}
        label={nextLabel}
        disabled={at === order.length - 1}
        aria-keyshortcuts="J"
        onClick={() => turn(1)}
      />
      <span className="docket-digits">
        <b>{at + 1}</b> {of} {order.length}
      </span>
    </div>
  );
}
