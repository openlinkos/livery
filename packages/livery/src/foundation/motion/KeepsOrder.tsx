import { Component, type RefObject } from "react";
import { keep, remember } from "./engine.ts";

export interface KeepsOrderProps {
  /** The element whose children come, go and change their places. */
  readonly list: RefObject<Element | null>;
  /** The entries, or whatever is another value when they may have changed. */
  readonly of: unknown;
  /** A selector, for parts that are no children of the list and that can change their size. */
  readonly parts?: string;
  /** For a list that draws only what is in view: what comes and goes without `of` was scrolled. */
  readonly scrolls?: boolean;
  /** For a list whose entries never go anywhere: it only says that they are others. */
  readonly still?: boolean;
  /** The box that the list scrolls in. What stays where it was in there has not moved. */
  readonly within?: RefObject<Element | null>;
  /**
   * For a list with entries that open: another value when one was opened or closed. What comes then
   * was there before, so it is no news, and what stood outside the view comes in with the others.
   */
  readonly opens?: unknown;
}

/**
 * Stands beside the entries of a list and tells the engine where they were. Only a class is asked
 * between the moment when React knows what will change and the moment when it changes it.
 */
export class KeepsOrder extends Component<KeepsOrderProps> {
  #end: (() => void) | undefined;

  override componentDidMount(): void {
    const { list, scrolls } = this.props;
    if (scrolls) this.#end = keep(list);
  }

  override componentWillUnmount(): void {
    this.#end?.();
  }

  override getSnapshotBeforeUpdate(before: KeepsOrderProps): null {
    const { list, of, parts, still, within, opens } = this.props;
    if (before.of !== of && list.current) {
      remember(list.current, still ? undefined : (parts ?? ""), {
        within: within?.current ?? list.current,
        unfolds: before.opens !== opens,
      });
    }
    return null;
  }

  // React asks for it beside the snapshot. There is nothing left to do.
  override componentDidUpdate(): void {}

  override render(): null {
    return null;
  }
}
