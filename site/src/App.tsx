import { build } from "virtual:build";
import {
  type ReactNode,
  StrictMode,
  Suspense,
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { createRoot, hydrateRoot } from "react-dom/client";
import { Taken, usePageAlive } from "./delivery/alive.ts";
import { fromServer, writeStyles } from "./delivery/still.ts";
import { Dressed } from "./frame/Dressed.tsx";
import { Frame } from "./frame/Frame.tsx";
import { LooksContext, useLooks } from "./looks.ts";
import {
  addressOf,
  isEmbedded,
  isSame,
  ownStyle,
  type Place,
  placeOf,
  remember,
  usualFor,
  type View,
} from "./place.ts";
import { load, pageOf, type Route, routeOf } from "./routes.ts";
import { isReady, programOf, ready, wear } from "./styles.ts";

/** Shows the change as a movement from the old picture to the new one, where the browser can. */
function turn(kind: "mode" | "style", change: () => void | Promise<void>): void {
  const still = document.documentElement.dataset.motion === "none" || document.hidden;
  if (still || isEmbedded || !("ViewTransition" in window)) {
    void change();
    return;
  }
  const { ready } =
    "types" in ViewTransition.prototype
      ? document.startViewTransition({ update: change, types: [kind] })
      : document.startViewTransition(change);
  // The browser gives the movement up when the window changes its size meanwhile. The change has been
  // made all the same.
  ready.catch(() => {});
}

/** Keeps the place, and the address in step with it. */
function usePlace(start: Place, isAlive: boolean) {
  const [place, setPlace] = useState(start);
  const latest = useRef(start);
  latest.current = place;
  /** The page that a link leads to begins at its top. Back leads to where one had been. */
  const isNew = useRef(false);
  /** The look that was chosen last. It may have to be fetched before it is worn. */
  const wanted = useRef(start.view);
  const [fetching, setFetching] = useState<string>();
  /** The choices are counted, since they are not always worn in the order in which they were made. */
  const count = useRef(0);
  const newest = useRef(0);

  /** Called when the place that was gone to is on the page. */
  const settled = useRef(() => {});

  /** Goes to an address of the site. What it does not say about the look stays as it is. */
  const go = useCallback((href: string) => {
    const address = new URL(href, location.href);
    // Somewhere else, or a page as text.
    if (address.origin !== location.origin) return void open(address, "_blank", "noopener");
    if (address.pathname.endsWith(".md")) return location.assign(address);
    const next = placeOf(address, wanted.current);
    if (!isSame(next.view, wanted.current)) {
      wanted.current = next.view;
      newest.current = ++count.current;
      setFetching(undefined);
    }
    const show = () => {
      const address = addressOf(next.path, next.view, next.hash);
      // A screen in a page has no history of its own, or Back would go back in there first.
      history[isEmbedded ? "replaceState" : "pushState"](null, "", address);
      isNew.current = next.path !== latest.current.path;
      setPlace(next);
    };
    // A page about another style changes the look with it.
    if (next.view.style === latest.current.view.style) return show();
    const drawn = () =>
      new Promise<void>((resolve) => {
        settled.current = resolve;
        startTransition(show);
      });
    void Promise.all([ready(next.view.style), load(next.path, next.view.language)]).then(() =>
      turn("style", drawn),
    );
  }, []);

  const choose = useCallback((said: Partial<View>) => {
    const next = { ...wanted.current, ...said };
    wanted.current = next;
    const own = ++count.current;
    // On the page about a style, another style is another page.
    const { path } = latest.current;
    const to = said.style && ownStyle(path) ? `/styles/${said.style}` : path;
    // From now on, and not only when it is worn: a choice that goes back for a moment looks refused.
    setFetching(next.style);
    const update = () => {
      // The browser lets a movement wait, and what was chosen after it may be worn before it.
      if (own < newest.current) return;
      newest.current = own;
      if (wanted.current === next) setFetching(undefined);
      setPlace((now) => ({ ...now, path: now.path === path ? to : now.path, view: next }));
    };
    const show = () => {
      // Somebody has chosen something else in the meantime, and that is on its way.
      if (wanted.current !== next) return;
      remember(next);
      // At once, and not only when it is seen: a slow browser takes a while to begin the movement.
      const { path: now, hash } = latest.current;
      history.replaceState(history.state, "", addressOf(now === path ? to : now, next, hash));
      const change = () => flushSync(update);
      if (said.mode) turn("mode", change);
      else if (said.style) turn("style", change);
      else update();
    };
    if (isReady(next.style)) return show();
    ready(next.style).then(show, () => {
      if (wanted.current !== next) return;
      wanted.current = latest.current.view;
      setFetching(undefined);
    });
  }, []);

  const { style } = place.view;
  useLayoutEffect(() => wear(style), [style]);

  useLayoutEffect(() => {
    if (isNew.current) scrollTo(0, 0);
    isNew.current = false;
  }, [place.path]);
  useLayoutEffect(() => {
    if (place) settled.current();
  }, [place]);

  // When the window changes its size between the change and the movement, Chromium shows nothing new
  // for four seconds. No movement takes as long as this. In a layout effect, because the others wait
  // for the movement.
  useLayoutEffect(() => {
    if (!place) return;
    const timer = setTimeout(() => {
      const { activeViewTransition } = document as { activeViewTransition?: ViewTransition | null };
      activeViewTransition?.skipTransition();
    }, 1000);
    return () => clearTimeout(timer);
  }, [place]);

  // The address says at every moment what is seen, so that it can be sent to somebody.
  useEffect(() => {
    const address = addressOf(place.path, place.view, place.hash);
    if (address !== location.pathname + location.search + location.hash) {
      history.replaceState(history.state, "", address);
    }
  }, [place]);

  useEffect(() => {
    // At once, so that the page is as long as it was when the browser scrolls to where one had been.
    const back = () => {
      const next = placeOf(location);
      wanted.current = next.view;
      newest.current = ++count.current;
      setFetching(undefined);
      const show = () => flushSync(() => setPlace(next));
      void ready(next.view.style).then(show);
    };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);

  // The page around a screen says how it wants to have it. React makes the HTML anew when something
  // changes that it has not taken over yet, so `delivery/asleep.ts` keeps what is said before that.
  useEffect(() => {
    if (!isEmbedded || !isAlive) return;
    const listen = ({ origin, source, data }: MessageEvent) => {
      if (origin === location.origin && source === window.parent) choose(data as Partial<View>);
    };
    addEventListener("message", listen);
    return () => removeEventListener("message", listen);
  }, [choose, isAlive]);

  return { place, go, choose, fetching } as const;
}

/** Loads what a link leads to as soon as somebody points at it. */
function useLinksAhead(worn: View): void {
  const latest = useRef(worn);
  latest.current = worn;
  useEffect(() => {
    const look = ({ target }: Event) => {
      const link = target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.origin !== location.origin || link.target === "_blank") return;
      void load(link.pathname, latest.current.language).catch(() => {});
      const asked = new URLSearchParams(link.search).get("style");
      const style = ownStyle(link.pathname) ?? asked ?? latest.current.style;
      void ready(style).catch(() => {});
    };
    addEventListener("pointerover", look);
    addEventListener("focusin", look);
    return () => {
      removeEventListener("pointerover", look);
      removeEventListener("focusin", look);
    };
  }, []);
}

/** What the server writes, and the first render in the browser with it: nothing of this device. */
const clock = { timeZone: "UTC", now: build.at };

interface SiteProps {
  readonly route: Route;
  readonly navigate: (href: string) => void;
  readonly isAlive: boolean;
  readonly children: ReactNode;
}

/** Everything but a screen, which has the time of its product. */
function Site({ route, navigate, isAlive, children }: SiteProps) {
  // The times cost a second render of the whole page and answer nobody, so they come last.
  const isTimely = useDeferredValue(isAlive);
  const { style } = useLooks().place.view;
  return (
    <Dressed navigate={navigate} style={programOf(style)} {...(!isTimely && clock)}>
      <Frame route={route}>{children}</Frame>
    </Dressed>
  );
}

interface AppProps {
  readonly start: Place;
  /** The language of the HTML that the application takes over. */
  readonly language?: View["language"] | undefined;
}

export function App({ start, language }: AppProps) {
  const [isAlive, take] = usePageAlive(language !== undefined);
  const { place: asked, go, choose, fetching } = usePlace(start, isAlive);
  // For somebody who has chosen nothing the page stays the same, and nothing of it is rendered again.
  const place = useMemo(() => {
    const written = usualFor(asked.path, language);
    return isAlive || isSame(asked.view, written) ? asked : { ...asked, view: written };
  }, [isAlive, asked, language]);
  const looks = useMemo(
    () => ({ place, worn: asked.view, go, choose, fetching }),
    [place, asked, go, choose, fetching],
  );
  useLinksAhead(asked.view);
  const route = routeOf(place.path);
  const { name, id } = route;
  const page = useMemo(() => {
    const Page = pageOf({ name, id });
    return (
      <Suspense>
        {/* From screen to screen the frame of the product stays. */}
        <Page key={name === "screen" ? name : id} id={id} />
        <Taken then={take} />
      </Suspense>
    );
  }, [name, id, take]);
  return (
    <LooksContext value={looks}>
      {name === "screen" ? (
        page
      ) : (
        <Site route={route} navigate={go} isAlive={isAlive}>
          {page}
        </Site>
      )}
    </LooksContext>
  );
}

/**
 * React knows the words with which older browsers say that a movement was given up or ended, and
 * takes those of newer ones for a mistake. The page has changed all the same.
 */
function onRecoverableError(error: unknown): void {
  const isGivenUp =
    error instanceof DOMException && ["AbortError", "InvalidStateError"].includes(error.name);
  if (!isGivenUp) reportError(error);
}

export function show(place: Place): void {
  const root = document.getElementById("root");
  if (!root) throw new Error("index.html has no #root");
  const language = fromServer(root, place.path);
  const application = (
    <StrictMode>
      <App start={place} language={language} />
    </StrictMode>
  );
  if (language) {
    writeStyles(root);
    hydrateRoot(root, application, { onRecoverableError });
  } else createRoot(root, { onRecoverableError }).render(application);
}
