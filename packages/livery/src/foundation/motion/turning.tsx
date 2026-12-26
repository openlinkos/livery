import * as React from "react";
import { type ReactNode, useCallback, useLayoutEffect, useRef, useTransition } from "react";
import { staysHere } from "../address.ts";
import { setTurning } from "./engine.ts";
import { isMover, type Mover } from "./running.ts";
import { motionNow } from "./setting.ts";

// From page to page the browser moves pictures: one of the old page and one of the new one. React
// asks for them at the right moment, however long the router needs to fetch the next page. A part
// that both pages have goes over from one to the other, when it has the same name in both.

const kind = "livery-turn";
const properties = ["view-transition-name", "view-transition-class"] as const;
/**
 * What a style finds as a class, in `::view-transition-group(.livery-page)`. The names are the same,
 * but what stands directly in the provider gets another one from React.
 */
const names = { page: "livery-page", title: "livery-title" } as const;

const title = '[data-livery="page-header.title"]';
const page = '[data-livery="page"]';

const isSeen = (element: Element) => {
  const { top, bottom, width } = element.getBoundingClientRect();
  return width > 0 && bottom > 0 && top < window.innerHeight;
};

/** One element of the page, and only when it is the only one: a name can be given once. */
function only(selector: string): Mover | undefined {
  const found = [...document.querySelectorAll(selector)].filter(isMover).filter(isSeen);
  return found.length === 1 ? found[0] : undefined;
}

const named = new Set<Mover>();
function give(element: Mover | undefined, name: string): void {
  if (!element) return;
  for (const property of properties) element.style.setProperty(property, name);
  named.add(element);
}
function takeBack(): void {
  for (const { style } of named) {
    for (const property of properties) style.removeProperty(property);
  }
  named.clear();
}

/** The link that was pressed last. It is what the next page is about. */
let pressed: { readonly link: Element; readonly at: number } | undefined;
export function watchLinks(): () => void {
  const onClick = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    pressed = link && staysHere(event) ? { link, at: performance.now() } : undefined;
  };
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}

const pathOf = (link: Element) =>
  link instanceof HTMLAnchorElement ? new URL(link.href).pathname : undefined;

/** The words of a link, and not all of the row or the card that it opens. */
const wordsOf = (link: Element): Mover | undefined => {
  const part = link.querySelector('[data-livery$=".label"], [data-livery$=".title"]') ?? link;
  return isMover(part) && isSeen(part) ? part : undefined;
};

/** What the next page may take over from the one that goes. */
interface Turn {
  readonly from: string;
  /** Whether it began at a link in the page, which then becomes the title of the next one. */
  readonly byLink: boolean;
}

/** Names what the old page hands over. */
function prepare(): Turn {
  takeBack();
  const inPage = pressed && performance.now() - pressed.at < 1000 && pressed.link.closest(page);
  const words = inPage && pressed ? wordsOf(pressed.link) : undefined;
  give(only(page), names.page);
  give(words ?? only(title), names.title);
  setTurning(true);
  return { from: location.pathname, byLink: words !== undefined };
}

/** Names what the new page has instead. The browser looks at it after this. */
function handOver({ from, byLink }: Turn): void {
  takeBack();
  const end = () => {
    setTurning(false);
    takeBack();
  };
  const { activeViewTransition: turning } = document as {
    activeViewTransition?: ViewTransition | null;
  };
  give(only(page), names.page);
  // Back from an object, its title goes into the row that it came from.
  const links = byLink ? [] : [...document.querySelectorAll(`${page} a[href]`)];
  const back = links.find((link) => pathOf(link) === from);
  give((back && wordsOf(back)) ?? only(title), names.title);
  if (turning) void turning.finished.finally(end);
  else requestAnimationFrame(() => requestAnimationFrame(end));
}

const { ViewTransition, addTransitionType } = React as Partial<
  Pick<typeof React, "ViewTransition" | "addTransitionType">
>;

/** Goes to another page through the router of the project, with a movement where there is one. */
export function useTurning(navigate: ((href: string) => void) | undefined) {
  const [isTurning, start] = useTransition();
  const turn = useRef<Turn>(undefined);
  useLayoutEffect(() => {
    if (isTurning || !turn.current) return;
    handOver(turn.current);
    turn.current = undefined;
  }, [isTurning]);

  const go = useCallback(
    (href: string) => {
      if (!navigate) return;
      if (!addTransitionType || motionNow() === "none" || document.hidden) {
        navigate(href);
        return;
      }
      turn.current = prepare();
      start(() => {
        addTransitionType(kind);
        navigate(href);
      });
    },
    [navigate],
  );
  return navigate && go;
}

const onlyTurns = { [kind]: "auto", default: "none" } as const;

/** Everything that a page is made of. Only a turn moves it, and no other change. */
export function Turning({ children }: { readonly children: ReactNode }) {
  if (!ViewTransition) return children;
  return (
    <ViewTransition default="none" enter="none" exit="none" share="none" update={onlyTurns}>
      {children}
    </ViewTransition>
  );
}
