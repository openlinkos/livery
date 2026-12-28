import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openSite, type Site } from "../scripts/browser.ts";
import type { Language } from "../src/model.ts";
import { siteOf } from "../src/site.ts";
import { origin as published, repository, root, textOf } from "../src/sources/repository.ts";

const addresses = [...siteOf().pages].filter(([, page]) => page.type !== "lost");
let site: Site;
const html = new Map<string, string>();
const text = new Map<string, string>();
beforeAll(async () => {
  site = await openSite();
  for (const [address] of addresses) {
    const [page, plain] = await Promise.all([
      fetch(site.origin + address, { headers: { referer: `${site.origin}/` } }),
      fetch(`${site.origin}${address === "/" ? "/index" : address}.md`),
    ]);
    expect(page.status, address).toBe(200);
    expect(plain.status, `${address} as text`).toBe(200);
    html.set(address, await page.text());
    text.set(address, await plain.text());
  }
});
afterAll(() => site.close());

const all = (source: string, pattern: RegExp) =>
  [...source.matchAll(pattern)].map(([, one]) => one);
const wrong = (test: (page: string, address: string) => unknown) =>
  [...html].filter(([address, page]) => test(page, address)).map(([address]) => address);

describe("every page", () => {
  it("has one heading of the first level, one main part and a way to it", () => {
    expect(wrong((page) => all(page, /<(h1)[ >]/g).length !== 1)).toEqual([]);
    expect(wrong((page) => all(page, /<(main)[ >]/g).length !== 1)).toEqual([]);
    expect(wrong((page) => !/<main[^>]* id="content"/.test(page))).toEqual([]);
    expect(wrong((page) => !page.includes('href="#content"'))).toEqual([]);
  });

  it("goes down the levels of its headings one by one", () => {
    expect(
      wrong((page) => {
        const levels = all(page, /<h([1-6])[ >]/g).map(Number);
        return levels.some((one, index) => index > 0 && one > (levels[index - 1] ?? 0) + 1);
      }),
    ).toEqual([]);
  });

  it("has no style in the text, and no script but the line that has the font read", () => {
    expect(wrong((page) => /<style|\sstyle="|\son\w+="/.test(page))).toEqual([]);
    const line = `<script>document.fonts.load("1em Geist")</script>\n</head>`;
    expect(wrong((page) => !page.includes(line))).toEqual([]);
    expect(wrong((page) => /<script(?![^>]* src=)/.test(page.replace(line, "")))).toEqual([]);
  });

  it("has a title of its own", () => {
    const titles = [...html.values()].map(
      (page) => all(page, /<html lang="([^"]+)"/g)[0] + (all(page, /<title>([^<]+)</g)[0] ?? ""),
    );
    expect(titles.filter((one, index) => !one || titles.indexOf(one) !== index)).toEqual([]);
  });

  it("names its address and the page in the other language", () => {
    expect(
      wrong((page, address) => {
        const other = address === "/zh" ? "/" : address.replace(/^\/zh(?=\/)/, "");
        const chinese = other === "/" ? "/zh" : `/zh${other}`;
        return !(
          page.includes(`rel="canonical" href="${published}${address}"`) &&
          page.includes(`hreflang="en" href="${published}${other}"`) &&
          page.includes(`hreflang="zh" href="${published}${chinese}"`) &&
          page.includes(`<html lang="${/^\/zh/.test(address) ? "zh-CN" : "en"}"`)
        );
      }),
    ).toEqual([]);
  });

  it("leads only to what is there", async () => {
    const ids = new Map(
      [...html].map(([address, page]) => [address, new Set(all(page, /\sid="([^"]+)"/g))]),
    );
    const broken = new Set<string>();
    const files = new Set<string>();
    for (const [address, page] of html)
      for (const href of all(page, /<a [^>]*href="([^"]+)"/g)) {
        if (!href) continue;
        const link = href.replaceAll("&amp;", "&");
        if (link.startsWith(repository)) {
          const path = /\/(?:blob|tree|edit)\/main\/([^#]+)/.exec(link)?.[1];
          if (path && !existsSync(join(root, decodeURI(path)))) broken.add(`${address} ${link}`);
          continue;
        }
        if (/^https?:/.test(link)) continue;
        // What stands behind the question mark chooses something on the page and does not lead elsewhere.
        const [path = "", hash] = link.replace(/\?[^#]*/, "").split("#");
        const to = path === "" ? address : path;
        if (/\.\w+$/.test(to) || to.startsWith("/view/")) files.add(to);
        else if (!html.has(to)) broken.add(`${address} ${link}`);
        else if (hash && !ids.get(to)?.has(decodeURIComponent(hash)))
          broken.add(`${address} ${link}`);
      }
    for (const file of files)
      if ((await fetch(site.origin + file)).status !== 200) broken.add(file);
    expect([...broken]).toEqual([]);
  });

  it("is there as text with the same headings", () => {
    const plain = (one: string) => one.replace(/<[^>]+>|[`*]|&\w+;|&#\w+;|[<>&"']/g, "").trim();
    expect(
      [...html].flatMap(([address, page]) => {
        const written = plain(text.get(address) ?? "");
        return all(page.replace(/<details>[\s\S]*?<\/details>/g, ""), /<h2[^>]*>([\s\S]*?)<\/h2>/g)
          .map((one) => plain(one ?? ""))
          .filter((one) => !written.includes(one))
          .map((one) => `${address}: ${one}`);
      }),
    ).toEqual([]);
  });
});

describe("the rules of a style", () => {
  const written = (id: string, language: Language) => [
    ...(textOf(`styles/${id}/RULES.md`, language).markdown.split(/^## /m)[3] ?? "").matchAll(
      /^(\d+)\. (\S+)/gm,
    ),
  ];

  it("have the numbers of the source on their page, where a list goes on with another number", async () => {
    const page = await (await site.visit(1440, "light")).newPage();
    for (const [address, { language, path, type }] of addresses) {
      const id = /^\/styles\/([\w-]+)\/rules$/.exec(path)?.[1];
      if (!id || type !== "document") continue;
      await page.goto(address);
      // What the browser counts for a point of a numbered list is what stands before it.
      const shown = await page.locator("main ol > li").evaluateAll((all) =>
        all.map((one) => {
          const points = [...(one.parentElement?.children ?? [])] as HTMLLIElement[];
          let number = (one.parentElement as HTMLOListElement).start - 1;
          for (const point of points.slice(0, points.indexOf(one as HTMLLIElement) + 1))
            number = point.hasAttribute("value") ? point.value : number + 1;
          return number;
        }),
      );
      const wanted = written(id, language).map(([, number]) => Number(number));
      expect(shown.slice(0, wanted.length), address).toEqual(wanted);
    }
    await page.context().close();
  });

  it("have the same numbers on the page of a part", () => {
    for (const [address, page] of addresses) {
      if (page.type !== "part") continue;
      const wanted = new Set(written(page.style.id, page.rulesLanguage).map(([one]) => one));
      for (const { number, markdown } of page.rules) {
        const begins = `${number}. ${/^\S+/.exec(markdown)?.[0]}`;
        expect(wanted.has(begins), `${address} ${begins}`).toBe(true);
        expect(html.get(address), address).toContain(`<ol start="${number}">`);
        expect(text.get(address), address).toContain(`\n${begins}`);
      }
    }
  });
});

describe("the list for agents", () => {
  it("has every page as text and the documents of the repository", async () => {
    const list = await (await fetch(`${site.origin}/llms.txt`)).text();
    const missing = addresses
      .filter(([, page]) => page.language === "en" && page.type !== "part")
      .map(([address]) => `${published}${address === "/" ? "/index" : address}.md`)
      .filter((one) => !list.includes(one));
    expect(missing).toEqual([]);
    for (const path of all(list, new RegExp(`${published}(/[^)\\s]*)`, "g")))
      expect((await fetch(`${site.origin}${path}`)).status, path).toBe(200);
  });
});
