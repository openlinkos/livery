import { readdirSync, readFileSync } from "node:fs";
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

const styles = await Promise.all(
  readdirSync(new URL("../styles", import.meta.url)).map(async (id) => {
    const at = new URL(`../styles/${id}/example/driver.ts`, import.meta.url).href;
    const { driver } = (await import(/* @vite-ignore */ at)) as { driver: Driver };
    const style = JSON.parse(read(`styles/${id}/style.json`)) as {
      capabilities?: Record<string, Declared>;
    };
    return { id, driver, declared: style.capabilities ?? {} };
  }),
);

describe("the list of capabilities", () => {
  it("has a check for every line, and no check without a line", () => {
    expect(Object.keys(checksWith(expect)).sort()).toEqual(
      capabilities.map((one) => one.id).sort(),
    );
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
    async ({ id: name, width }, { expect: own }) => {
      const contexts: BrowserContext[] = [];
      const open = async (): Promise<Desk> => {
        const context = await served.open(width, "light");
        contexts.push(context);
        const page = await context.newPage();
        page.setDefaultTimeout(6000);
        const go = async (address: string) => {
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
      } finally {
        for (const context of contexts) await context.close();
      }
    },
  );
});
