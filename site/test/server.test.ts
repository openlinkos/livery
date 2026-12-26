// How the image answers. Needs the image, or nginx with the same configuration, in LIVERY_SITE.
import { describe, expect, test } from "vitest";
import { phone, published, quiet, useSite } from "./site.ts";

describe.skipIf(!published)("the server", () => {
  const ask = (path: string, encoding = "gzip, br", headers: Record<string, string> = {}) =>
    fetch(published + path, { headers: { "accept-encoding": encoding, ...headers } });
  const open = useSite();

  const every = ["/", "/healthz", "/robots.txt", "/nowhere", "/assets/gone.js", "/spec/tokens.md"];
  test.each(every)("answers %s with every header that protects", async (path) => {
    const { headers } = await ask(path);
    const policy = headers.get("content-security-policy") ?? "";
    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("style-src 'self'");
    expect(policy).toContain("script-src 'self'");
    expect(policy).not.toMatch(/unsafe|https?:|\*/);
    expect(headers.get("x-content-type-options")).toBe("nosniff");
    expect(headers.get("referrer-policy")).toBe("same-origin");
    expect(headers.get("strict-transport-security")).toMatch(/max-age=\d{8}/);
    expect(headers.get("permissions-policy")).toContain("camera=()");
    expect(headers.get("x-robots-tag")).toBeNull();
  });

  test("says that it is well", async () => {
    const answer = await ask("/healthz");
    expect([answer.status, await answer.text()]).toEqual([200, "ok\n"]);
  });

  test("lets search engines in", async () => {
    expect(await (await ask("/robots.txt")).text()).toBe("User-agent: *\nAllow: /\n");
  });

  test("answers every page with its words, and with 404 what is no page", async () => {
    for (const path of [
      "/",
      "/styles",
      "/styles/",
      "/start",
      "/foundations/colour",
      "/patterns/empty",
      "/pages/console/machines.failed?style=nacre",
    ]) {
      const answer = await ask(path);
      expect(answer.status, path).toBe(200);
      expect(answer.headers.get("cache-control"), path).toBe("no-cache");
      expect(answer.headers.get("content-type"), path).toBe("text/html; charset=utf-8");
      expect(answer.headers.get("content-encoding"), path).toBe("br");
      expect(await answer.text(), path).toMatch(/<div id="root"[^>]*>.*<h1/s);
    }
    for (const path of [
      "/nowhere",
      "/spec/x",
      "/patterns/x",
      "/foundations/x",
      "/start/x",
      "/pages/console/nothing",
      "/en/index.html/x",
    ]) {
      const lost = await ask(path);
      expect(lost.status, path).toBe(404);
      expect(lost.headers.get("cache-control"), path).toBe("no-cache");
      expect(await lost.text(), path).toContain("This page does not exist");
    }
  });

  test("leads from a style that is not offered to those that are", async () => {
    const answer = await fetch(`${published}/styles/none`, { redirect: "manual" });
    expect([answer.status, answer.headers.get("location")]).toEqual([302, "/styles"]);
  });

  // The address first, then what was chosen on this device, then the browser.
  test.each([
    ["/", {}, "en"],
    ["/", { "accept-language": "zh-CN,zh;q=0.9" }, "zh-CN"],
    ["/", { "accept-language": "zh", cookie: "livery_language=en" }, "en"],
    ["/", { cookie: "a=b; livery_language=zh-CN" }, "zh-CN"],
    ["/?language=en", { "accept-language": "zh" }, "en"],
    ["/?mode=dark&language=zh-CN", { cookie: "livery_language=en" }, "zh-CN"],
    ["/?style=nacre", { "accept-language": "zh" }, "en"],
    ["/nowhere", { "accept-language": "zh" }, "zh-CN"],
  ])("answers %s for %j in %s", async (path, headers, language) => {
    const answer = await ask(path, "br", headers);
    expect(await answer.text()).toContain(`<html lang="${language}"`);
    expect(answer.headers.get("vary")).toBe("Accept-Encoding, Accept-Language, Cookie");
  });

  test("does not send a page again that has not changed", async () => {
    const tag = (await ask("/")).headers.get("etag") ?? "";
    expect(tag).not.toBe("");
    const again = await ask("/", "gzip, br", { "if-none-match": tag });
    expect([again.status, await again.text()]).toEqual([304, ""]);
  });

  test("keeps what never changes, and packs it", async () => {
    const page = await (await ask("/")).text();
    const files = [...page.matchAll(/"(\/assets\/[^"]+\.(?:js|css))"/g)].map(([, file]) => file);
    expect(files.length).toBeGreaterThan(1);
    for (const file of new Set(files)) {
      for (const [accepted, sent] of [
        ["gzip, br", "br"],
        ["gzip", "gzip"],
        ["identity", null],
      ] as const) {
        const { status, headers } = await ask(file ?? "", accepted);
        expect(status).toBe(200);
        expect(headers.get("content-encoding"), `${file} for ${accepted}`).toBe(sent);
        expect(headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
        expect(headers.get("vary")).toContain("Accept-Encoding");
        expect(headers.get("content-type")).toMatch(/^text\/(javascript|css); charset=utf-8$/);
      }
    }
    const gone = await ask("/assets/gone.js");
    expect([gone.status, gone.headers.get("cache-control")]).toEqual([404, "no-cache"]);
  });

  test("has every document as it was written, and says which version it is", async () => {
    const answer = await ask("/components/button.md");
    expect(answer.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(await answer.text()).toMatch(/^# Button\n/);
    // Who says nothing about a language gets English, and Chinese is one word more.
    for (const [address, title] of [
      ["/start.md", "# Get started"],
      ["/start.md?language=zh-CN", "# 开始使用"],
      ["/index.md", "# Restyle a whole project"],
      ["/pages/console/machines.failed.md", "# Machines: Failed"],
      ["/components/button.md?language=zh-CN", "# Button"],
    ] as const) {
      const text = await ask(address);
      expect(text.headers.get("content-type"), address).toBe("text/markdown; charset=utf-8");
      expect(await text.text(), address).toContain(title);
    }
    expect(await (await ask("/build.json")).json()).toMatchObject({
      sha: expect.stringMatching(/^[\da-f]{7}$/),
    });
  });

  test("gives a phone the first page with less than 250 kB of scripts and style sheets", async () => {
    await open(
      "/",
      async ({ page }) => {
        await page.getByRole("heading", { name: /Restyle a whole project/, level: 1 }).waitFor();
        await quiet(page);
        // With the product page that stands in it and its chart. Until December 2026 that was a console
        // with a window of its own, which this did not count: 200 kB, and 380 kB more in the window.
        const bytes = await page.evaluate(() =>
          (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
            .filter(({ name }) => /\.(js|css)$/.test(name))
            .reduce((sum, { encodedBodySize }) => sum + encodedBodySize, 0),
        );
        expect(bytes).toBeGreaterThan(100_000);
        expect(bytes).toBeLessThan(250_000);
      },
      phone,
    );
  });
});
