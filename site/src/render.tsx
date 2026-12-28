import { renderToStaticMarkup } from "react-dom/server";
import type { Still } from "./islands/still.tsx";
import type { Page } from "./model.ts";
import { AroundPage, type PictureSize } from "./pages/context.tsx";
import { PageView } from "./pages/page.tsx";
import { languages, type Site, siteOf, wordsOf } from "./site.ts";
import { place } from "./sources/links.ts";
import { origin } from "./sources/repository.ts";
import { manifestOf } from "./sources/styles.ts";
import { valuesOf } from "./sources/values.ts";
import { llmsOf, markdownOf } from "./text.ts";

export { llmsOf, markdownOf, siteOf };

/** The style that the site itself is built in. It is the only place that names one. */
const look = "ledger";

export interface Assets {
  /** Addresses of the files that every page loads. */
  script: string;
  /** What the script imports, so that a browser asks for all of it at once. */
  imports?: string[];
  styles: string[];
  /** What the example application loads in each style. */
  runs?: Record<string, string[]>;
  /** Addresses of the pictures, by style, id, size and mode. */
  pictures: Record<string, { to: string; width: number; height: number }>;
}

/**
 * The font is in the style sheet, and a browser reads it when it first meets a letter in it: after it has laid out the
 * page once with another font. This line has it read before. It waits for the style sheet, and the browser reads no
 * further meanwhile, so it stands last in the head. The policy in server/nginx.conf names it by its hash, and refuses
 * every other script in the HTML.
 */
const readFont = `document.fonts.load("1em Geist")`;

const escaped = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

let grounds: { light: string; dark: string } | undefined;
function groundOf() {
  if (!grounds) {
    const { values } = manifestOf(look);
    const found = valuesOf(look, values)
      .flatMap((one) => one.values)
      .find((one) => one.name === values.ground);
    grounds = { light: found?.light ?? "", dark: found?.dark ?? "" };
  }
  return grounds;
}

/** The file of a page, without the ending: /index, /zh, /styles/x. */
export const fileOf = (address: string) => (address === "/" ? "/index" : address);

export function render(page: Page, site: Site, assets: Assets): string {
  const words = wordsOf(page.language);
  const picture = (style: string, id: string, size: PictureSize): Still | undefined => {
    const [light, dark] = (["light", "dark"] as const).map(
      (mode) => assets.pictures[`${style}/${id}-${size}-${mode}`],
    );
    return light && dark
      ? { light: light.to, dark: dark.to, width: light.width, height: light.height }
      : undefined;
  };
  const body = renderToStaticMarkup(
    <AroundPage value={{ site, page, picture }}>
      <PageView page={page} />
    </AroundPage>,
  );
  const address = place(page.path, page.language);
  const title = page.path === "/" ? `Livery: ${page.title}` : titleOf(page, site);
  const lost = page.type === "lost";
  const ground = groundOf();
  // The application asks for its files one after the other. The page around it has them brought before that.
  const ahead = stylesIn(page).flatMap((style) => assets.runs?.[style] ?? []);
  const kinds = { js: "script", css: "style", woff2: "font" } as Record<string, string>;
  const prefetched = [...new Set(ahead)].map(
    (one) =>
      `<link rel="prefetch" href="${one}" as="${kinds[one.split(".").at(-1) ?? ""]}"${one.endsWith(".css") ? "" : " crossorigin"}>`,
  );
  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`,
    `<meta name="color-scheme" content="light dark">`,
    `<title>${escaped(title)}</title>`,
    `<meta name="description" content="${escaped(page.description)}">`,
    `<meta name="theme-color" media="(prefers-color-scheme: light)" content="${ground.light}">`,
    `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${ground.dark}">`,
    ...(lost
      ? []
      : [
          `<link rel="canonical" href="${origin}${address}">`,
          ...languages.map(
            (one) =>
              `<link rel="alternate" hreflang="${one}" href="${origin}${place(page.path, one)}">`,
          ),
          `<link rel="alternate" hreflang="x-default" href="${origin}${page.path}">`,
          `<link rel="alternate" type="text/markdown" href="${fileOf(address)}.md">`,
          `<meta property="og:type" content="website">`,
          `<meta property="og:site_name" content="Livery">`,
          `<meta property="og:title" content="${escaped(title)}">`,
          `<meta property="og:description" content="${escaped(page.description)}">`,
          `<meta property="og:url" content="${origin}${address}">`,
          `<meta property="og:locale" content="${words.locale}">`,
        ]),
    ...cardOf(page, assets),
    `<link rel="icon" href="/favicon.ico" sizes="32x32">`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
    `<link rel="manifest" href="/site.webmanifest">`,
    ...assets.styles.map((one) => `<link rel="stylesheet" href="${one}">`),
    `<script type="module" src="${assets.script}"></script>`,
    ...(assets.imports ?? []).map((one) => `<link rel="modulepreload" href="${one}">`),
    ...prefetched,
    `<script>${readFont}</script>`,
  ];
  return `<!doctype html>
<html lang="${page.language === "zh" ? "zh-CN" : "en"}">
<head>
${head.join("\n")}
</head>
<body>
${body}
</body>
</html>
`;
}

/**
 * The style in which the example application is seen first on a page. The demonstration has the others as well, and
 * their files would keep the first one waiting: a browser has six connections to the server.
 */
const stylesIn = (page: Page) =>
  page.type === "home"
    ? page.demo.acts.slice(0, 1).map((one) => one.style)
    : page.type === "style" || page.type === "part"
      ? [page.style.id]
      : [];

/** The picture that another site shows beside a link: the first screen of the style, or of the first style. */
function cardOf(page: Page, assets: Assets): string[] {
  const style = "style" in page && page.style ? page.style.id : undefined;
  const key = Object.keys(assets.pictures).find((one) =>
    style ? one.startsWith(`${style}/`) : true,
  );
  const id = key?.split("/")[0];
  const picture = id && assets.pictures[`${id}/card`];
  return picture
    ? [
        `<meta property="og:image" content="${origin}${picture.to}">`,
        `<meta property="og:image:width" content="${picture.width}">`,
        `<meta property="og:image:height" content="${picture.height}">`,
        `<meta name="twitter:card" content="summary_large_image">`,
      ]
    : [];
}

/** The name of the page, what it belongs to, and Livery. */
function titleOf(page: Page, site: Site) {
  const above =
    "style" in page && page.style && page.type !== "style"
      ? page.style.name
      : page.path.startsWith("/spec/")
        ? site.pages.get(place("/spec", page.language)) && wordsOf(page.language).nav.spec
        : undefined;
  return [page.title, above, "Livery"].filter(Boolean).join(" · ");
}
