import { existsSync } from "node:fs";
import type { Plugin, Rolldown } from "vite";
import { order } from "../src/order.ts";

type Groups = NonNullable<
  Exclude<NonNullable<Rolldown.OutputOptions["codeSplitting"]>, boolean>["groups"]
>;

/** A module of one of these folders, whatever the system writes between two folders. */
const from = (...patterns: string[]) =>
  new RegExp(`(?:^\\0|[\\\\/])(?:${patterns.join("|").replaceAll("/", "[\\\\/]")})[\\\\/.]`);

/** Components of Livery, by the names of their folders. */
const livery = (...names: string[]) =>
  `packages/livery/dist/(?:components/)?(?:${names.join("|")})`;

/** The style that everybody gets who has chosen none, as in src/styles.ts. */
const usualStyle = order.find((name) =>
  existsSync(new URL(`../../styles/${name}/manifest.json`, import.meta.url)),
);

/**
 * Which file of the built site a module goes into. Left to itself the bundler makes a file for every
 * set of pages that share something: 390 of them, most smaller than the request that asks for them.
 *
 * The files are few, so that a page is a handful of requests, and they are cut where change is. A file
 * names the files it needs, so a change goes up to those that use it and never down: what others have
 * written lies at the bottom, then Livery, then the pages. The first of these that wants a module gets
 * it, with everything that it needs and nobody has yet.
 *
 * What only some pages need is a file of its own without being named here: a document, the pages with
 * a table, the engine of the terminal. A page that brings something large is better alone, too, than in
 * a file that others need: they would wait for what it brings.
 */
const groups: Groups = [
  // The engine of the terminal comes after the page that has one.
  { name: "terminal-engine", test: from("@xterm", "terminal/engine") },
  // React, and what the frame of every page needs of the libraries.
  {
    name: "vendor",
    test: from(
      "rolldown/runtime",
      "vite/preload-helper",
      "node_modules/(?:react|react-dom|scheduler)",
      "@base-ui/react/(?:collapsible|csp-provider|direction-provider|radio|radio-group|tooltip)",
    ),
  },
  // What the frame of every page needs of Livery, and the components that are on most pages.
  {
    name: "core",
    test: from(
      livery(
        "foundation/[\\w-]+",
        "dates/moments",
        "lists/(?:failure|nothing)",
        "app-shell/AppShell",
        "breadcrumb",
        "button",
        "callout",
        "card",
        "code",
        "code-block",
        "copy-button",
        "empty-state",
        "fact-list",
        "grid",
        "icon",
        "icon-button",
        "inline",
        "link",
        "nav-list/(?:NavList|following|room)",
        "page",
        "page-header",
        "section",
        "segmented-control",
        "skeleton",
        "split",
        "stack",
        "status-badge",
        "tooltip",
      ),
    ),
  },
  // Before the tables and the forms, or a page with a figure would have to wait for those.
  {
    name: "charts",
    test: from(livery("bar-chart", "line-chart", "sparkline", "stat", "status-strip")),
  },
  // What opens over a page, and what else stands in the frame of a product.
  {
    name: "overlays",
    test: from(
      livery(
        "app-shell/ShellDrawer",
        "command-palette",
        "confirm-dialog",
        "dialog",
        "identity",
        "menu",
        "nav-list/More",
        "object-switcher",
        "popover",
        "shortcut",
        "time",
        "timeline",
        "toasts",
      ),
    ),
  },
  // Tables and forms, and what stands around them.
  {
    name: "controls",
    test: from(
      livery(
        "amount",
        "bulk-bar",
        "checkbox",
        "collapsible",
        "combobox",
        "duration-input",
        "field",
        "file-input",
        "filter-bar",
        "form",
        "identity-group",
        "list-detail",
        "live-indicator",
        "log-viewer",
        "meter",
        "number-input",
        "one-time-code-input",
        "pagination",
        "progress",
        "radio-group",
        "save-bar",
        "search-input",
        "secret-input",
        "select",
        "switch",
        "table",
        "tabs",
        "tag",
        "text-input",
        "textarea",
        "tree",
      ),
    ),
  },
  // Three that hardly any page has, and with which nobody else should wait.
  { name: "extras", test: from(livery("qr-code", "terminal")) },
  { name: "comparison", test: from(livery("diff")) },
  // Dates that a person chooses. They bring a library of their own.
  { name: "dates", test: from(livery("date-time-input", "time-range-input")) },
  // The frame of the site and the icons of the usual style. Every page has it, so it needs nothing that
  // is large: no chart, no table, and not what the specification says.
  {
    name: "site",
    test: from(
      "virtual:counts",
      "site/src/(?:main|App|title|order|brand|shots)",
      "site/src/frame/(?:Dressed|Family|Find|Footer|Frame|Header|LooksControl|SiteMenu|Stamp|StyleSwitch|style-choice)",
      "site/src/parts/(?:Ask|Near|Shot|Soon|Source|To)",
      "site/src/pages/lost",
      "site/src/style/(?:about|measured)",
      `styles/${usualStyle}/dist/src`,
    ),
  },
  // What is around a page that one reads, and the pages that lead to others: the lists of what there
  // is, but not yet what the specification says about each.
  {
    name: "reading",
    test: from(
      "packages/spec/dist/(?:catalogue|dom)",
      "pages/dist/(?:console/)?manifest",
      "docs/spec/[\\w-]+\\.md\\?(?:title|parts)",
      "site/src/(?:documents|gallery/names|docs/(?:chinese|groups|nav|patterns?)|foundations/(?:names|Others))",
      "site/src/parts/(?:Doc|Example|Here|PageText|Prose|Live)",
      "site/src/pages/(?:agents|document|foundations|page-set|patterns?|styles)",
    ),
  },
  // Everything that the specification says about the components and the tokens, and what shows them.
  {
    name: "reference",
    test: from(
      // What a component needs of it goes with the component.
      "packages/spec/dist/(?!runtime)[\\w-]+",
      "site/src/(?:room|parts/PartTiles|style/(?:roles|specimens|package|values)|docs/(?:given|server|Snippet|tokens\\.zh))",
      "site/src/pages/(?:component|components)",
      // What the examples of several components have.
      "site/src/(?:delivery/opened|components/identity-ada)",
    ),
  },
  // One example of the check, which two pages have.
  { name: "check", test: from("site/src/home/check") },
  // The first page. It has charts. The page about the changes is alone because of its timeline.
  { name: "home", test: from("site/src/(?:home|pages/home)") },
  // The page set: its frame, its words, its data and its pages.
  {
    name: "console",
    test: from(
      "site/src/(?:pages/screen|gallery)",
      "pages/dist/(?:lazy|page-set)",
      "pages/dist/console/(?:data|words|lazy|frame|around|copy|conditions|happenings)",
      "pages/dist/console/(?:pages|screens)/(?:alerts|channels|entry|machine|machine-[a-z]+|machines|monitors|overview|problem|run|settings|team|vault)",
    ),
  },
  // What the pages about the foundations share, and the one with the chart of all colours, which the
  // page about a style has too.
  { name: "foundation", test: from("site/src/pages/foundation", "site/src/foundations/topic") },
  { name: "colour", test: from("site/src/foundations/topics/colour", "site/src/style/Series") },
  // The page about a style, with the decisions of each. And the values of all of them, which are too
  // little for a file each.
  {
    name: "style",
    test: from("styles/[a-z]+/DESIGN", "site/src/style/Decisions", "site/src/pages/style"),
  },
  { name: "values", test: from("site/src/values") },
  // The icons of the other styles.
  {
    debugName: "styles",
    name: (id) => /styles[\\/]([\w-]+)[\\/]dist/.exec(id)?.[1]?.replace(/^/, "style-") ?? null,
  },
  // The examples of a component. Its page in the documentation is a file for each language.
  {
    debugName: "component",
    name: (id) => {
      if (id.endsWith("?code")) return null;
      const [, own] = /src[\\/]components[\\/]([\w-]+)\.tsx$/.exec(id) ?? [];
      const [, written] = /docs\.generated[\\/]([\w-]+)-\d+\.tsx$/.exec(id) ?? [];
      return own ?? written ?? null;
    },
  },
];

export const codeSplitting = { groups };

const helpers = "rolldownHelpers";

/**
 * The bundler always has its few helpers in a file of their own, which every page would ask for, and
 * then for the rest. This puts them into the file that every page has anyway.
 */
export function withoutHelpers(): Plugin {
  return {
    name: "without-helpers",
    apply: "build",
    applyToEnvironment: ({ name }) => name === "client",
    enforce: "post",
    generateBundle(_, bundle) {
      const chunks = Object.values(bundle).filter((file) => file.type === "chunk");
      const of = (name: string) => chunks.find((chunk) => chunk.name === name);
      const [small, vendor] = [of("rolldown-runtime"), of("vendor")];
      const [, body, exported] = /^(.*)export\{([^{}]*)\};\s*$/s.exec(small?.code ?? "") ?? [];
      if (!small || !vendor || !exported) throw new Error("the bundler has its helpers elsewhere");
      const nameOf = (file: string) => file.replace(/^.*\//, "");
      const entries = exported.split(",").map((one) => one.split(" as ").reverse().join(":"));
      const all = `const ${helpers}=(()=>{${body}return{${entries}}})();`;
      const asks = new RegExp(`import\\{([^{}]*)\\}from"\\./${nameOf(small.fileName)}";`);
      for (const chunk of chunks) {
        if (chunk === small) continue;
        const code = chunk.code.replace(asks, (_, names: string) => {
          const first =
            chunk === vendor ? all : `import{${helpers}}from"./${nameOf(vendor.fileName)}";`;
          return `${first}const{${names.replaceAll(" as ", ":")}}=${helpers};`;
        });
        chunk.code = code.replaceAll(small.fileName, vendor.fileName);
      }
      vendor.code += `export{${helpers}};`;
      delete bundle[small.fileName];
    },
  };
}
