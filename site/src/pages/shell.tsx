import { Callout } from "@openlinkos/livery-style-ledger/components/record.tsx";
import {
  DocumentPage,
  type DocumentPageProps,
} from "@openlinkos/livery-style-ledger/recipes/document-page.tsx";
import type { ReactNode } from "react";
import type { ShowcaseProps } from "../islands/showcase.tsx";
import type { Shown, StyleSummary } from "../model.ts";
import { type specification, specPath } from "../sources/links.ts";
import { onGitHub, repository } from "../sources/repository.ts";
import { sheets } from "../sources/screens.ts";
import { useAround } from "./context.tsx";
import { Island } from "./island.tsx";

/** public/favicon.svg, drawn in the page: as a file it would come a journey later than the bar around it, on every page. */
const Mark = () => (
  <svg
    viewBox="0 0 48 48"
    width={24}
    height={24}
    fill="none"
    strokeWidth={5.5}
    strokeLinecap="round"
    aria-hidden="true"
  >
    <circle stroke="light-dark(#0f172a, #e2e8f0)" cx="18.25" cy="24" r="11.5" />
    <path stroke="light-dark(#ab0072, #e552a5)" d="M36.522 14.705A11.5 11.5 0 0 1 36.522 33.295" />
  </svg>
);

/** The bar and the foot, the same on every page. */
export function useShell() {
  const { page, words, to, language } = useAround();
  const inside = (path: string) => page.path === path || page.path.startsWith(`${path}/`);
  const other = language === "en" ? "zh" : "en";
  const path = page.type === "lost" ? "/" : page.path;
  const own = path === "/" ? (language === "en" ? "/index" : "/zh") : to(path);
  return {
    brand: {
      name: "Livery",
      mark: <Mark />,
      to: to("/"),
    },
    parts: (["styles", "agents", "replace", "contribute", "spec", "changes"] as const).map(
      (name) => ({ to: to(`/${name}`), label: words.nav[name], here: inside(`/${name}`) }),
    ),
    action: (
      <a
        href={other === "zh" ? `/zh${path === "/" ? "" : path}` : path}
        hrefLang={other}
        lang={other}
      >
        {words.nav.other}
      </a>
    ),
    words: { parts: words.nav.parts, skip: words.nav.skip },
    foot: (
      <>
        <p>{words.foot.licence}</p>
        <a href={repository}>{words.foot.source}</a>
        {page.type !== "lost" && (
          <>
            <a href={onGitHub(page.source)}>{words.foot.correct}</a>
            <a href={`${own}.md`}>{words.foot.text}</a>
          </>
        )}
      </>
    ),
  };
}

type Menu = NonNullable<DocumentPageProps["menu"]>;
type Turn = NonNullable<DocumentPageProps["next"]>;

function useSpecMenu(): Menu {
  const { words, to, page } = useAround();
  const places = (names: readonly (typeof specification)[number][]) =>
    names.map((name) => ({
      to: to(specPath(name)),
      label: words.spec.pages[name],
      here: page.path === specPath(name),
    }));
  return {
    title: words.spec.menu,
    groups: [
      { places: places(["README"]) },
      { title: words.spec.groups.work, places: places(["use", "replace"]) },
      {
        title: words.spec.groups.contents,
        places: places(["style", "vocabulary", "recipes", "capabilities"]),
      },
      {
        title: words.spec.groups.make,
        places: places(["contribute", "layers", "difference", "reasons", "checks", "CHANGES"]),
      },
    ],
  };
}

export const stylePages = [
  "overview",
  "rationale",
  "rules",
  "values",
  "components",
  "recipes",
  "checks",
  "changes",
] as const;

function useStyleMenu(style: StyleSummary): Menu {
  const { words, to, page, site } = useAround();
  const base = `/styles/${style.id}`;
  const within = page.type === "part" ? page.what : undefined;
  const list = within && site.pages.get(to(`${base}/${within}`));
  return {
    title: words.style.menu(style.name),
    groups: [
      {
        title: style.name,
        places: stylePages.map((name) => {
          const path = name === "overview" ? base : `${base}/${name}`;
          return { to: to(path), label: words.style.pages[name], here: page.path === path };
        }),
      },
      // Beside one component stand the others.
      ...(list?.type === "parts"
        ? list.groups.map((group) => ({
            title: group.title,
            places: group.parts.map((one) => ({
              to: one.to,
              label: one.name,
              here: page.type === "part" && one.name === page.part.name,
            })),
          }))
        : []),
    ],
  };
}

/** The page before and the page after, in the order of the menu. */
function useTurn(menu: Menu | undefined): { previous?: Turn; next?: Turn } {
  const { words, page } = useAround();
  const all = menu?.groups.flatMap((group) => group.places) ?? [];
  // Beside a component only the other components are its neighbours.
  const places = page.type === "part" ? all.slice(stylePages.length) : all;
  const here = places.findIndex((one) => one.here);
  const turn = (index: number, word: string): Turn | undefined => {
    const found = here < 0 ? undefined : places[index];
    return found && { to: found.to, label: found.label, word };
  };
  const previous = turn(here - 1, words.page.previous);
  const next = turn(here + 1, words.page.next);
  return { ...(previous && { previous }), ...(next && { next }) };
}

/** A page that is looked up, with its neighbours when it has some. */
export function Sheet({
  title,
  lead,
  style,
  spec,
  contents = [],
  children,
}: {
  title: string;
  lead?: ReactNode;
  style?: StyleSummary | undefined;
  spec?: boolean;
  contents?: { id: string; label: string }[];
  children: ReactNode;
}) {
  const { words } = useAround();
  const ofSpec = useSpecMenu();
  const ofStyle = useStyleMenu(
    style ?? { id: "", name: "", version: "", summary: "", for: [], language: "en", paints: [] },
  );
  const menu = style ? ofStyle : spec ? ofSpec : undefined;
  return (
    <DocumentPage
      {...useShell()}
      {...(menu && { menu })}
      {...(contents.length > 1 && { contents: { title: words.page.contents, places: contents } })}
      {...useTurn(menu)}
      title={title}
      lead={lead}
    >
      {children}
    </DocumentPage>
  );
}

/** Screens or a component of a style, running. */
export function Showing({
  style,
  shown,
  size,
}: {
  style: StyleSummary;
  shown: Shown[];
  size: "page" | "part";
}) {
  const { words, picture } = useAround();
  const { title, pressed, usePart, ...rest } = words.stage;
  const first = shown[0]?.id ?? "";
  const desktop = size === "page" ? picture(style.id, first, "desktop") : undefined;
  const phone = size === "page" ? picture(style.id, first, "phone") : undefined;
  const sheet = shown.length > 1 ? picture(style.id, "screens", "sheet") : undefined;
  const props: ShowcaseProps = {
    style: { id: style.id, name: style.name },
    shown,
    size,
    ...(sheet && { sheet: { ...sheet, screens: sheets.screens } }),
    ...(desktop && { stills: { desktop, ...(phone && { phone }) } }),
    words: {
      ...rest,
      ...(size === "part" && { use: usePart }),
      pressed: pressed("{name}"),
      title: title("{screen}", "{style}"),
    },
  };
  return <Island name="showcase" props={props} />;
}

/** Says that what follows is not in the language of the page. */
export function Behind({ language }: { language: string }) {
  const around = useAround();
  return language === around.language ? null : <Callout>{around.words.notice.missing}</Callout>;
}
