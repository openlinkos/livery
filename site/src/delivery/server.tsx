import { build } from "virtual:build";
import { manifests } from "@openlinkos/livery-pages/manifest";
import { components, hyphenate } from "@openlinkos/livery-spec";
import { StrictMode } from "react";
import { prerender } from "react-dom/static";
import { App } from "../App.tsx";
import { patternsIn } from "../docs/pattern.ts";
import { specification } from "../documents.ts";
import { foundations } from "../foundations/names.ts";
import { nameOfScreen, screenOf } from "../gallery/names.ts";
import { ownStyle, usualFor, type View } from "../place.ts";
import { isPage, load, routeOf } from "../routes.ts";
import { fontsOf, styles as installed, neutral, ready, sheets } from "../styles.ts";
import { notedTitle } from "../title.ts";

// What the build has to know of the site. It runs in Node, see `build/stills.ts`.

export { build, neutral };

/** The addresses of the sheets of the styles, by their names. */
export const styles = Object.fromEntries(sheets);

/** The fonts of the first picture, by the names of the styles. The neutral base has none. */
export const fonts = Object.fromEntries(installed.map(({ name }) => [name, fontsOf(name)]));

/** Where nothing leads to what is there. Everything that a page has a link to is found by itself. */
export const seeds: readonly string[] = [
  "/",
  "/lost",
  "/pages",
  // The home page has this one in itself as soon as somebody asks for it.
  "/still/pages/console/overview",
  ...[...installed.map(({ name }) => name), neutral].map((name) => `/styles/${name}`),
  ...manifests.flatMap(({ name, screens }) => screens.map(({ id }) => `/pages/${name}/${id}`)),
  ...Object.keys(components).map((name) => `/components/${hyphenate(name)}`),
  ...specification.map(({ id }) => (id ? `/spec/${id}` : "/spec")),
];

/** What there is to read beside the documents, in English, for `/llms.txt`. */
export async function reading() {
  return {
    foundations: foundations.map(({ href, title, line }) => ({
      href,
      title: title("en"),
      about: line("en"),
    })),
    patterns: (await patternsIn("en")).map(({ id, title, question }) => ({
      href: `/patterns/${id}`,
      title,
      about: question,
    })),
    screens: manifests.flatMap(({ name, screens }) =>
      screens
        .filter(({ usual }) => usual)
        .map(({ id, page, shows }) => ({
          href: `/pages/${name}/${id}`,
          title: page,
          about: shows,
        })),
    ),
  };
}
export type Reading = Awaited<ReturnType<typeof reading>>;

// Links in a screen lead to pages of its product.
export { isPage };
export type IsPage = typeof isPage;

export interface Still {
  readonly html: string;
  readonly title: string;
  /** What sort of page it is. Those of one sort need the same. */
  readonly kind: string;
  /** What the document wears. */
  readonly look: string;
  /** For a screen of a page set: what one sees on it. */
  readonly shows: string | undefined;
  /** The page is about that look, and nobody gets it in another. */
  readonly isOwn: boolean;
}

function showsOf(path: string, language: View["language"]): string | undefined {
  const [, , , id = ""] = path.split("/");
  const screen = routeOf(path).name === "screen" ? screenOf(id) : undefined;
  return screen && nameOfScreen(screen, language).shows;
}

/** One page as HTML, as somebody sees it who has chosen nothing. */
export async function still(path: string, language: View["language"]): Promise<Still> {
  const view = usualFor(path, language);
  await Promise.all([ready(view.style), load(path, view.language)]);
  const errors: unknown[] = [];
  const { prelude } = await prerender(
    <StrictMode>
      <App start={{ path, hash: "", view }} language={language} />
    </StrictMode>,
    {
      // Everything at its place. What is too long for React would come after it, with a script.
      progressiveChunkSize: Number.POSITIVE_INFINITY,
      onError: (error) => void errors.push(error),
    },
  );
  if (errors.length > 0) throw errors[0];
  return {
    html: await new Response(prelude).text(),
    title: notedTitle() ?? "Livery",
    kind: routeOf(path).name,
    shows: showsOf(path, language),
    look: view.style,
    isOwn: ownStyle(path) !== undefined,
  };
}
