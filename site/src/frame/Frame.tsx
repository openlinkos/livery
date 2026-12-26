import { type ReactNode, useEffect, useRef } from "react";
import { useLooks } from "../looks.ts";
import type { Route } from "../routes.ts";
import { copy, useWords } from "../words.ts";
import { Footer } from "./Footer.tsx";
import { Header } from "./Header.tsx";

const words = copy({ skip: "Skip to the content" }, { skip: "跳到正文" });

interface FrameProps {
  readonly route: Route;
  readonly children: ReactNode;
}

/** Stands around every page of the site except the screens, and stays while they change. */
export function Frame({ route, children }: FrameProps) {
  const { path } = useLooks().place;
  const { skip } = useWords(words);

  // Where a screen reader goes on after a link.
  const main = useRef<HTMLElement>(null);
  const shown = useRef(path);
  useEffect(() => {
    if (shown.current !== path) main.current?.focus({ preventScroll: true });
    shown.current = path;
  }, [path]);

  return (
    <div className="site">
      <a className="skip" href="#main">
        {skip}
      </a>
      <Header route={route} />
      <main className="site-main" id="main" ref={main} tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
