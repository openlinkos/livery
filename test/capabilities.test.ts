import { readdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import type { BrowserContext } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Served, servePreview, settled, type Width } from "../preview/scripts/serve.ts";
import { checksWith, type Desk } from "./capabilities.ts";
import type { Driver } from "./driver.ts";

/** What people can do in every style, done in the example application of each: spec/capabilities.md. */
interface Capability {
  id: string;
  what: string;
  widths: Width[];
  keyboard?: true;
  required: boolean;
  /** The addresses that the check opens, the first one first. */
  at: string[];
  /** What the check does and what it looks for, for whoever makes a style and does not read this file. */
  tested: string;
}
type Declared = "has" | { "stands-in": string } | { "has-not": string };

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const { capabilities } = JSON.parse(read("spec/capabilities.json")) as {
  capabilities: Capability[];
};

let served: Served;
beforeAll(async () => {
  served = await servePreview();
});
afterAll(() => served.close());

/** `pnpm progress` names the folder of one style, which may be half done and stand elsewhere. */
const folders = process.env.LIVERY_STYLE
  ? [pathToFileURL(`${process.env.LIVERY_STYLE}/`)]
  : readdirSync(new URL("../styles", import.meta.url)).map(
      (id) => new URL(`../styles/${id}/`, import.meta.url),
    );
const styles = await Promise.all(
  folders.map(async (folder) => {
    const { driver } = (await import(
      /* @vite-ignore */ new URL("example/driver.ts", folder).href
    )) as { driver: Driver };
    const style = JSON.parse(readFileSync(new URL("style.json", folder), "utf8")) as {
      id: string;
      capabilities?: Record<string, Declared>;
    };
    return { id: style.id, driver, declared: style.capabilities ?? {} };
  }),
);

describe("the list of capabilities", () => {
  it("has a check for every line, and no check without a line", () => {
    expect(Object.keys(checksWith(expect)).sort()).toEqual(
      capabilities.map((one) => one.id).sort(),
    );
  });

  it("says for every line at which address it is tested, and how", () => {
    const silent = capabilities.filter(
      (one) => one.tested.length < 40 || one.at.length === 0 || one.at.some((at) => at[0] !== "/"),
    );
    expect(silent.map((one) => one.id)).toEqual([]);
  });

  it("is the same in the document and in the data", () => {
    const document = read("spec/capabilities.md");
    const lines = [
      ...document.matchAll(/^\| `([a-z-]+\.[a-z-]+)` \| (.+?) \| (.+?) \| (.+?) \|$/gm),
    ];
    expect(lines.map(([, id, what, widths, required]) => ({ id, what, widths, required }))).toEqual(
      capabilities.map((one) => ({
        id: one.id,
        what: one.what,
        widths: one.widths.join(", ") + (one.keyboard ? ", keyboard" : ""),
        required: one.required ? "Required" : "Optional",
      })),
    );
  });
});

describe.each(styles)("$id", ({ id, driver, declared }) => {
  it("declares every capability, and has or stands in for each that is required", () => {
    expect(Object.keys(declared).sort()).toEqual(capabilities.map((one) => one.id).sort());
    const without = Object.entries(declared)
      .filter(([, entry]) => typeof entry === "object" && "has-not" in entry)
      .map(([name]) => name);
    const required = capabilities.filter((one) => one.required).map((one) => one.id);
    expect(without.filter((name) => required.includes(name))).toEqual([]);
  });

  const tested = capabilities
    .filter((one) => {
      const entry = declared[one.id];
      return !(typeof entry === "object" && "has-not" in entry);
    })
    .flatMap((one) => one.widths.map((width) => ({ ...one, width })));

  it.concurrent.for(tested)(
    "$id at $width: $what",
    async ({ id: name, width, at: listed }, { expect: own }) => {
      const contexts: BrowserContext[] = [];
      let first: string | undefined;
      const open = async (): Promise<Desk> => {
        const context = await served.open(width, "light");
        contexts.push(context);
        const page = await context.newPage();
        page.setDefaultTimeout(6000);
        const go = async (address: string) => {
          first ??= address;
          await page.goto(`${served.origin}/view/${id}${address}`);
        };
        const at = async (address: string) => {
          await go(address);
          await settled(page);
        };
        return {
          page,
          driver,
          at,
          go,
          address: () => {
            const { pathname, search } = new URL(page.url());
            return (pathname.replace(`/view/${id}`, "") || "/") + search;
          },
          colleague: async (address) => {
            const other = await open();
            await other.at(address);
            return other;
          },
        };
      };
      try {
        await checksWith(own)[name]?.(await open());
        own(first, "the first address in spec/capabilities.json").toBe(listed[0]);
      } finally {
        for (const context of contexts) await context.close();
      }
    },
  );
});
