import { NavList } from "@openlinkos/livery";
import { type ReactNode, useEffect, useRef } from "react";
import { useNavOf } from "../docs/nav.ts";
import { useLooks } from "../looks.ts";
import { areaOf, routeOf } from "../routes.ts";
import { useTitle } from "../title.ts";
import { parts, useWords } from "../words.ts";
import "./doc.css";
import { Here, type Place } from "./Here.tsx";
import { PageText } from "./PageText.tsx";
import { To } from "./To.tsx";

interface DocProps {
  readonly title: string;
  readonly description?: ReactNode;
  /** What this page is one of. */
  readonly up?: { readonly href: string; readonly label: string };
  /** What one can do with the page, beside its title. */
  readonly actions?: ReactNode;
  /** Its parts, for the list at the side. */
  readonly places?: readonly Place[];
  /** Without a list of its parts, for a page with something wide on it. */
  readonly wide?: boolean;
  readonly children: ReactNode;
}

/** A page that one reads: the others of its area, the text, and what is in it. */
export function Doc({ title, description, up, actions, places = [], wide, children }: DocProps) {
  useTitle(title);
  return (
    <div className="band doc">
      <SideNav />
      <article className={wide ? "doc-main doc-wide" : "doc-main"}>
        <header className="doc-head">
          {up && (
            <To href={up.href} className="doc-up">
              {up.label}
            </To>
          )}
          <h1 className="page-title">{title}</h1>
          <PageText />
          {description && <p className="lead">{description}</p>}
          {actions}
        </header>
        {children}
      </article>
      {!wide && <Here places={places} />}
    </div>
  );
}

/** The other pages of the area. It keeps its own place while one goes from page to page. */
function SideNav() {
  const { path } = useLooks().place;
  const route = routeOf(path);
  const items = useNavOf(route);
  const names = useWords(parts);
  const area = areaOf(route);
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const current = place.current?.querySelector<HTMLElement>(`a[href^="${CSS.escape(path)}"]`);
    const list = place.current;
    if (!current || !list) return;
    const { top, bottom } = current.getBoundingClientRect();
    const around = list.getBoundingClientRect();
    if (top < around.top || bottom > around.bottom) {
      list.scrollTop += top - around.top - around.height / 3;
    }
  }, [path]);
  if (!area || items.length === 0) return null;
  return (
    <div className="doc-nav" ref={place}>
      <NavList label={names[area]} items={items} current={path} />
    </div>
  );
}
