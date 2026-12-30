import type { CDPSession, Page } from "playwright";
import type { Seen } from "./affected.ts";
import { type Bundle, bundleAt, functionsOf, type Ran } from "./bundle.ts";

/** What the browser tells of a script: every function of it that ran, and those inside of one that did. */
interface Script {
  url: string;
  functions: Ran[];
}

/** So many pages are enough to see whether the application is served from its source. */
const enough = 4;
/** A page that does not answer any more is closed all the same. */
const longest = 3000;

/** Whether a document says something before any script has run. */
const isWhole = (html: string) =>
  html
    .replace(/<(script|style|noscript|template|title)\b[\s\S]*?<\/\1>|<[^>]*>/g, " ")
    .replace(/\s+/g, " ").length > 200;

const classesOn = (page: Page) =>
  page.evaluate(() => [
    ...new Set([...document.querySelectorAll("[class]")].flatMap((one) => [...one.classList])),
  ]);

/**
 * Writes down which files of the source run on which page, and which classes stand there, while the pages are looked
 * at for something else. After a change only the pages have to be opened again on which it can be noticed.
 */
export class Trace {
  private readonly files: string[];
  private readonly loaded = new Set<string>();
  private readonly pages = new Map<string, { ran: Set<string>; classes: Set<string> }>();
  private readonly known = new Map<string, string | undefined>();
  private readonly bundles = new Map<string, Promise<Bundle | undefined>>();
  /** The texts of the source from which the application was built, where the server says it. */
  readonly built = new Map<string, string>();
  /** Pages of which not everything was seen, because they could not be opened or were gone too soon. */
  private readonly missed = new Set<string>();
  private followed = 0;
  /** Whether the pages come with their words, so that a part of the source runs where nobody sees it. */
  private isWritten = false;

  constructor(files: string[]) {
    // Of two that end alike the longer one is meant: "lib/src/a.ts" and not "src/a.ts".
    this.files = [...files].sort((one, other) => other.length - one.length);
  }

  /** The file of the source that an address names. A server for development sends each by itself. */
  private readonly fileOf = (url: string): string | undefined => {
    if (!this.known.has(url)) {
      const path = `/${decodeURIComponent(url.split(/[?#]/)[0] ?? "")}`;
      this.known.set(
        url,
        /\/node_modules\//.test(path)
          ? undefined
          : this.files.find((one) => path.endsWith(`/${one}`)),
      );
    }
    return this.known.get(url);
  };

  /** What a script was built from, when it has a source map. */
  private bundleOf(url: string): Promise<Bundle | undefined> {
    const known = this.bundles.get(url);
    if (known) return known;
    const coming = bundleAt(url, this.fileOf).then((bundle) => {
      for (const [file, text] of bundle?.texts ?? []) this.built.set(file, text);
      return bundle;
    });
    this.bundles.set(url, coming);
    return coming;
  }

  /** Why nobody can tell here what runs where. */
  private get blind(): string | undefined {
    if (this.isWritten)
      return "the server writes the pages itself, and nobody sees which files it does that with";
    if (this.followed >= enough && this.loaded.size === 0)
      return "the application was built without source maps or made smaller, and nobody sees which part of the source runs on a page";
    return undefined;
  }

  /** Follows a page from before it opens. What it gives back is called when the page has shown everything. */
  async follow(page: Page, address: string): Promise<() => Promise<void>> {
    if (this.blind) return async () => undefined;
    const documents: Promise<string>[] = [];
    if (this.followed < enough)
      page.on("response", (one) => {
        if (one.request().resourceType() === "document" && one.frame() === page.mainFrame())
          documents.push(one.text().catch(() => ""));
      });
    const miss = () => {
      this.missed.add(address);
    };
    let session: CDPSession;
    try {
      session = await page.context().newCDPSession(page);
      await session.send("Profiler.enable");
      await session.send("Profiler.startPreciseCoverage", { callCount: false, detailed: false });
    } catch {
      return async () => miss();
    }
    return async () => {
      try {
        if ((await Promise.all(documents)).some(isWhole)) this.isWritten = true;
        const all = Promise.all([
          session.send("Profiler.takePreciseCoverage") as Promise<{ result: Script[] }>,
          classesOn(page),
        ]);
        const late = new Promise<undefined>((done) => setTimeout(done, longest));
        const [scripts, classes] = (await Promise.race([all, late])) ?? [];
        if (scripts)
          await this.take(address, scripts.result, classes ?? [], new URL(page.url()).origin);
        else miss();
        this.followed++;
      } catch {
        miss();
      }
    };
  }

  /** Writes down which classes stand on a page now. It has others than before when it draws itself for another width. */
  async glance(page: Page, address: string) {
    if (this.blind) return;
    const own = this.pageAt(address);
    for (const one of await classesOn(page).catch(() => [])) own.classes.add(one);
  }

  private pageAt(address: string) {
    const own = this.pages.get(address) ?? { ran: new Set(), classes: new Set() };
    this.pages.set(address, own);
    return own;
  }

  private async take(address: string, scripts: Script[], classes: string[], origin: string) {
    const own = this.pageAt(address);
    for (const one of classes) own.classes.add(one);
    for (const { url, functions } of scripts) {
      const file = this.fileOf(url);
      if (!file) {
        const bundle = url.startsWith(`${origin}/`) ? await this.bundleOf(url) : undefined;
        for (const one of bundle?.files ?? []) this.loaded.add(one);
        for (const one of bundle?.ranIn(functions) ?? []) own.ran.add(one);
        continue;
      }
      this.loaded.add(file);
      if (functionsOf(functions).some((one) => one.count > 0)) own.ran.add(file);
    }
  }

  /** What was seen on each kind of page. */
  seen(shapeOf: (address: string) => string): Seen {
    const unsure = [...new Set([...this.missed].map(shapeOf))].sort();
    const { blind } = this;
    const seen: Seen = {
      loaded: [...this.loaded].sort(),
      ran: {},
      classes: {},
      unsure,
      ...(blind && { blind }),
    };
    for (const [address, { ran, classes }] of this.pages) {
      const shape = shapeOf(address);
      seen.ran[shape] = [...new Set([...(seen.ran[shape] ?? []), ...ran])].sort();
      seen.classes[shape] = [...new Set([...(seen.classes[shape] ?? []), ...classes])].sort();
    }
    return seen;
  }
}
