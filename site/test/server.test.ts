import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openSite, type Site } from "../scripts/browser.ts";
import { ids } from "../src/sources/styles.ts";

let site: Site;
beforeAll(async () => {
  site = await openSite();
});
afterAll(() => site.close());
const get = (path: string, headers: Record<string, string> = {}) =>
  fetch(site.origin + path, { redirect: "manual", headers });

describe("the server", () => {
  it("answers whether it is well, and says which commit it was built from", async () => {
    expect(await (await get("/healthz")).text()).toBe("ok\n");
    const build = (await (await get("/build.json")).json()) as { sha: string };
    expect(build.sha).toMatch(/^[0-9a-f]{40}$/);
  });

  it("asks search engines to stay away until the site is announced", async () => {
    for (const path of ["/", "/zh", "/styles", "/index.md", "/nothing-here", "/llms.txt"])
      expect((await get(path)).headers.get("x-robots-tag"), path).toBe("noindex, nofollow");
    expect(await (await get("/robots.txt")).text()).toContain("Disallow: /\n");
  });

  it("shows the first page in Chinese to a browser that is set to Chinese", async () => {
    const chinese = { "accept-language": "zh-CN,zh;q=0.9,en;q=0.8" };
    const sent = await get("/?a=b", chinese);
    expect(sent.status).toBe(302);
    expect(sent.headers.get("location")).toMatch(/\/zh\?a=b$/);
    expect(sent.headers.get("vary")).toContain("Accept-Language");
    // A step from within the site is a choice of the reader.
    expect((await get("/", { ...chinese, referer: `${site.origin}/zh` })).status).toBe(200);
    expect((await get("/", { "accept-language": "de, zh;q=0.5" })).status).toBe(200);
    expect((await get("/styles", chinese)).status).toBe(200);
  });

  it("leads from the old address of how a style is made to the present one", async () => {
    for (const [old, now] of [
      ["/spec/contribute", "/contribute"],
      ["/zh/spec/contribute", "/zh/contribute"],
      ["/spec/contribute.md", "/contribute.md"],
    ] as const) {
      const answer = await get(old);
      expect(answer.status, old).toBe(301);
      expect(answer.headers.get("location"), old).toMatch(new RegExp(`(?<!spec)${now}$`));
      expect((await get(now)).status, now).toBe(200);
    }
  });

  it("tells an agent first what to do in a project in which somebody has begun", async () => {
    for (const id of ids) {
      const short = await (await get(`/${id}`)).text();
      expect(short).toBe(await (await get(`/${id}.md`)).text());
      // The title, one sentence about the style, and then this.
      const first = short.split("\n\n")[2];
      expect(first).toContain("When the project has a `.livery/` folder already");
      expect(first).toContain("run the two lines below again");
      expect(first).toContain("`node .livery/livery.mjs update`");
      expect(short).toContain(`\nnode livery.mjs use ${id}\n`);
      // Who asks for a page is led to the one with the pictures, and its first section says the same.
      for (const [path, folder] of [
        [`/styles/${id}.md`, "folder already"],
        [`/zh/styles/${id}.md`, "已经有"],
      ] as const) {
        const start = (await (await get(path)).text()).split("\n## ")[1];
        expect(start, path).toContain(folder);
        expect(start, path).toContain("`node .livery/livery.mjs update`");
        expect(start, path).toContain(`/${id}.md`);
      }
    }
  });

  it("says in the right language that a page is not there", async () => {
    for (const [path, words] of [
      ["/nothing-here", 'lang="en"'],
      ["/lost", 'lang="en"'],
      ["/zh/nothing/here", 'lang="zh-CN"'],
      ["/assets/nothing.js", 'lang="en"'],
    ] as const) {
      const answer = await get(path);
      expect(answer.status, path).toBe(404);
      expect(await answer.text(), path).toContain(words);
      expect(answer.headers.get("cache-control")).toBe("no-cache");
    }
  });

  it("sends each kind of file as what it is, packed", async () => {
    const page = await (await get("/")).text();
    const script = /src="(\/assets\/[^"]+\.js)"/.exec(page)?.[1] ?? "";
    const style = /href="(\/assets\/[^"]+\.css)"/.exec(page)?.[1] ?? "";
    for (const [path, type] of [
      ["/", "text/html"],
      ["/styles/", "text/html"],
      ["/zh/spec/vocabulary", "text/html"],
      ["/index.md", "text/markdown"],
      ["/llms.txt", "text/plain"],
      [script, "text/javascript"],
      [style, "text/css"],
    ] as const)
      for (const encoding of ["br", "gzip"]) {
        const answer = await get(path, { "accept-encoding": encoding });
        expect(answer.status, path).toBe(200);
        expect(answer.headers.get("content-type")?.toLowerCase(), path).toBe(
          `${type}; charset=utf-8`,
        );
        expect(answer.headers.get("vary"), path).toContain("Accept-Encoding");
        if (path !== "/llms.txt" || encoding === "gzip")
          expect(answer.headers.get("content-encoding"), `${path} ${encoding}`).toBe(encoding);
      }
    expect((await get(script)).headers.get("cache-control")).toContain("immutable");
    expect((await get("/")).headers.get("cache-control")).toBe("no-cache");
  });

  it("allows nothing but files of the site", async () => {
    for (const path of ["/", "/nothing-here", "/view/any/thing", "/index.md"]) {
      const answer = await get(path);
      const policy = answer.headers.get("content-security-policy") ?? "";
      expect(policy, path).toMatch(
        /^default-src 'none'; script-src 'self'( 'sha256-[^']+')?; style-src 'self'[; ]/,
      );
      expect(policy, path).not.toContain("unsafe");
      expect(policy, path).toContain(
        path.startsWith("/view/") ? "frame-ancestors 'self'" : "frame-ancestors 'none'",
      );
      expect(answer.headers.get("x-content-type-options")).toBe("nosniff");
      expect(answer.headers.get("strict-transport-security")).toContain("max-age");
    }
  });

  it("allows the one line in the head of a page by its hash", async () => {
    for (const path of ["/", "/zh/styles", "/nothing-here", "/view/ledger/"]) {
      const answer = await get(path);
      const policy = answer.headers.get("content-security-policy") ?? "";
      const lines = [...(await answer.text()).matchAll(/<script>([^<]*)<\/script>/g)];
      const hashes = lines.map(
        ([, line = ""]) => ` 'sha256-${createHash("sha256").update(line).digest("base64")}'`,
      );
      expect(hashes, path).toHaveLength(path.startsWith("/view/") ? 0 : 1);
      expect(policy, path).toContain(`script-src 'self'${hashes.join("")};`);
    }
  });
});
