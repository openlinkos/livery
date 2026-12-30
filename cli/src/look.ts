import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { elementOf, type Missing, measuredOf, together } from "./arrivals.ts";
import { openBrowser, runningOf } from "./browser.ts";
import { content, type Question } from "./content.ts";
import { explore, missing } from "./explore.ts";
import { keyOf, readJson } from "./files.ts";
import { type Held, heldText } from "./held.ts";
import { Pictures, type Side } from "./picture.ts";
import { type Lock, paths, readProject, write, writeIgnore } from "./project.ts";
import { routesOf } from "./routes.ts";
import { count, UserError } from "./say.ts";
import { partsOf, styleAt } from "./styles.ts";
import { ask, desktop, drawn, phone } from "./visit.ts";

export interface LookOptions {
  /** Addresses, or names of states in the file of the project. Without any: one page of every kind. */
  which: string[];
  url?: string | undefined;
  dark?: boolean | undefined;
  /** The folder with the example of the style and its pictures. */
  reference: string;
}

interface Taken {
  name: string;
  address: string;
  kind: string;
  window?: Buffer;
  phone?: Buffer;
  dark?: Buffer;
  /** How many rows it shows. */
  rows: number;
  /** Fonts of the style that did not load, so that the pictures show another one. */
  fonts: Missing[];
}
export interface Compared {
  name: string;
  kind: string;
  /** The page of the style beside it, or nothing when the style has no picture of this kind. */
  beside?: string;
  pictures: { at: Question["at"]; file: string; questions: string[] }[];
}
export interface Looked {
  /** Which application was looked at, for the report. */
  how: string;
  pages: Compared[];
  notLooked: { what: string; why: string }[];
  /** What was kept from the server meanwhile. */
  held: Held;
  /** Every kind of page in the dark, a few together. */
  dark: { file: string; pages: string[] }[];
  /** Fonts of the style that these pictures do not show, each cause once. */
  fonts: Missing[];
}

/** Of which state of the source there are pictures of every kind of page. */
export interface Pictured {
  key: string;
  kinds: string[];
}
export const picturedPath = `${paths.cache}/looked.json`;
/** Whether every kind of page was pictured since the source changed for the last time. */
export function picturedOf(root: string, source: string[]): Pictured | undefined {
  if (!existsSync(join(root, picturedPath))) return undefined;
  const pictured = readJson<Pictured>(join(root, picturedPath));
  return pictured.key === keyOf(root, source) ? pictured : undefined;
}

/** The height of the part of a page in which its title and its actions stand. */
const head = 320;

/** Puts pages of a project beside the page of the same kind in the example of the style. It does not judge. */
export async function look(root: string, lock: Lock, options: LookOptions): Promise<Looked> {
  const project = readProject(root);
  const { manifest } = styleAt(join(root, lock.path));
  const recipes = Object.fromEntries(
    partsOf(manifest)
      .filter((one) => one.kind === "recipe")
      .map((one) => [one.name, one.export]),
  );
  const { which } = options;
  const states = (project.states ?? []).filter((one) => which.includes(one.name));
  const wanted = which.filter((one) => !states.some((state) => state.name === one));
  const wrong = wanted.find((one) => !one.startsWith("/"));
  if (wrong !== undefined)
    throw new UserError(
      `"${wrong}" is neither an address, which begins with /, nor a state in ${paths.project}.`,
    );
  const mode = options.dark ? "dark" : "light";
  const fonts = (manifest.fonts ?? []).map((one) => one.family);
  const taken = new Map<string, Taken>();

  const browser = await openBrowser(root);
  try {
    const running = await runningOf(root, options.url, project);
    try {
      const { notLooked, linked, held } = await explore({
        browser,
        url: running.url,
        routes: routesOf(root, lock.source, [lock.path]),
        still: true,
        ...(project.signIn && { signIn: project.signIn }),
        ...(project.reads && { reads: project.reads }),
        ...(project.writes && { writes: project.writes }),
        ...(project.skip && { skip: project.skip }),
        ...(states.length > 0 && { states }),
        ...(which.length > 0 && { only: [...wanted, ...states.map((one) => one.at)] }),
        look: async ({ name, address, device, opened, kind: what }) => {
          const { page } = opened;
          if (address === missing) return;
          const isState = what !== "page" || states.some((one) => one.name === name);
          if (which.length > 0 && !isState && !wanted.includes(address)) return;
          const key = name.replace(/ on a phone$/, "");
          let one = taken.get(key);
          if (!one) {
            const kind = project.kinds?.[address] ?? (await ask(page, "kind", recipes));
            const rows = await page
              .locator("main tbody tr, main [role=row], main li, main article")
              .count();
            one = { name: key, address, kind, rows, fonts: [] };
            taken.set(key, one);
          }
          const absent = await opened.missing(fonts);
          one.fonts.push(...absent.filter((it) => it.rule === "font-missing"));
          await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
          await drawn(page);
          one[device.phone ? "phone" : "window"] = await page.screenshot();
          if (!device.phone && which.length === 0 && !options.dark) {
            await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
            await drawn(page);
            one.dark = await page.screenshot();
          }
        },
      });
      // Of each kind the first one that something stands on, in the order in which the application leads to them.
      if (which.length === 0) {
        const place = (one: Taken) => {
          const at = linked.indexOf(one.address);
          return at < 0 ? linked.length : at;
        };
        const best = new Map<string, Taken>();
        for (const one of taken.values()) {
          const other = best.get(one.kind);
          const [mine, its] = [Math.min(one.rows, 4), Math.min(other?.rows ?? -1, 4)];
          if (!other || mine > its || (mine === its && place(one) < place(other)))
            best.set(one.kind, one);
        }
        for (const [name, one] of taken) if (best.get(one.kind) !== one) taken.delete(name);
      }
      const pictures = new Pictures(browser);
      const folder = `${paths.out}/look`;
      rmSync(join(root, folder), { recursive: true, force: true });
      mkdirSync(join(root, folder), { recursive: true });
      writeIgnore(root);
      const pages: Compared[] = [];
      for (const one of taken.values()) {
        const number = String(pages.length + 1).padStart(2, "0");
        pages.push(
          await compared(one, `${folder}/${number}-${one.kind}`, {
            root,
            pictures,
            mode,
            style: manifest.name,
            reference: options.reference,
          }),
        );
      }
      const dark: Looked["dark"] = [];
      const inDark = [...taken.values()].filter((one) => one.dark);
      for (let at = 0; at < inDark.length; at += 4) {
        const some = inDark.slice(at, at + 4);
        const rows: Buffer[] = [];
        for (let row = 0; row < some.length; row += 2)
          rows.push(
            await pictures.together(
              some.slice(row, row + 2).map((one) => ({
                picture: one.dark as Buffer,
                type: "image/png",
                name: one.name,
              })),
              true,
            ),
          );
        const file = `${folder}/dark-${dark.length + 1}.png`;
        const sides = rows.map((picture) => ({ picture, type: "image/png", name: "" }));
        writeFileSync(join(root, file), await pictures.together(sides, false));
        dark.push({ file, pages: some.map((one) => one.name) });
      }
      if (which.length === 0 && pages.length > 0)
        write(root, picturedPath, {
          key: keyOf(root, lock.source),
          kinds: pages.map((one) => one.kind),
        } satisfies Pictured);
      const substituted = together([...taken.values()].flatMap((one) => one.fonts));
      return { how: running.how, pages, notLooked, held: held(), dark, fonts: substituted };
    } finally {
      running.stop();
    }
  } finally {
    await browser.close();
  }
}

interface Setting {
  root: string;
  pictures: Pictures;
  mode: "light" | "dark";
  style: string;
  reference: string;
}

async function compared(
  { name, kind, ...own }: Taken,
  path: string,
  { root, pictures, mode, style, reference }: Setting,
): Promise<Compared> {
  // The first page of this kind of which the style has a picture. Not every style has every page in the dark.
  const pictureOf = (id: string, width: number) =>
    [mode, "light"]
      .map((it) => `${reference}/example/pictures/${id}-${width}-${it}.jpg`)
      .find((it) => existsSync(join(root, it)));
  const screen = content.screens.find(
    (one) => one.recipe === kind && pictureOf(one.id, desktop.width),
  );
  const asked = [...(content.questions.every ?? []), ...(content.questions[kind] ?? [])];
  const found: Compared["pictures"] = [];
  const put = async (at: Question["at"], sides: Side[], isBeside: boolean, clip?: Side["clip"]) => {
    const questions = asked
      .filter((one) => one.at === at && (sides.length > 1 || !one.both))
      .map((one) => one.ask);
    if (questions.length === 0) return;
    const file = `${path}-${at}.png`;
    const cut = sides.map((side) => ({ ...side, ...(clip && { clip }) }));
    writeFileSync(join(root, file), await pictures.together(cut, isBeside));
    found.push({ at, file, questions });
  };
  const sidesOf = (picture: Buffer, width: number): Side[] => {
    const other = screen && pictureOf(screen.id, width);
    return [
      { picture, type: "image/png", name: `This project: ${name}` },
      ...(other
        ? [
            {
              picture: readFileSync(join(root, other)),
              type: "image/jpeg",
              name: `${style}: ${screen?.title}`,
            },
          ]
        : []),
    ];
  };
  if (own.window) {
    const sides = sidesOf(own.window, desktop.width);
    const { width, height } = desktop;
    await put("page", sides, true);
    await put("head", sides, false, { x: 0, y: 0, width, height: head });
    await put("body", sides, false, { x: 0, y: head, width, height: height - head });
  }
  if (own.phone) await put("phone", sidesOf(own.phone, phone.width), true);
  return { name, kind, ...(screen && { beside: screen.title }), pictures: found };
}

/** The pictures with the questions that belong to them. */
export function lookText(
  { how, pages, notLooked, held, dark, fonts }: Looked,
  style: string,
  which: string[] = [],
): string {
  const missed = notLooked.map((one) => `- ${one.what}: ${one.why}`);
  if (pages.length === 0)
    return [
      `No page of the application ${how} could be shown, so there is nothing to compare.${missed.length > 0 ? ` This is why:\n${missed.join("\n")}` : " Each address leads to a page that says nothing of its own."}`,
      ...(heldText(held).length > 0 ? [heldText(held).join("\n")] : []),
      `Open one of these addresses in a browser and see what is missing there. When somebody has to sign in, or data comes only after a request that is not a GET, \`livery guide states\` says how to write that into ${paths.project}. Then: \`livery look\`.`,
    ].join("\n\n");
  let number = 0;
  const parts = pages.map((one) =>
    [
      `${one.name}, taken as the recipe \`${one.kind}\`${one.beside ? `, with "${one.beside}" of ${style}` : `. ${style} has no picture of this kind, so the page stands alone`}`,
      ...one.pictures.flatMap((it) => [
        `  ${it.file}`,
        ...it.questions.map((words) => `    ${++number}. ${words}`),
      ]),
    ].join("\n"),
  );
  const substitutes = fonts.map(
    (one) => `${elementOf(one, style)}, did not load: ${measuredOf(one)}. ${one.hint}.`,
  );
  return [
    ...(fonts.length > 0
      ? [
          `These pictures are taken in a substitute font. ${substitutes.join(" ")} Correct this and take the pictures again before you answer the questions.`,
        ]
      : []),
    `${count(pages.length, "page")} to compare. Open one picture at a time and answer its questions with yes or no, and with what you see there.`,
    ...parts,
    ...(dark.length > 0
      ? [
          [
            `In the dark, ${count(pages.length, "page")}:`,
            ...dark.map((one) => `  ${one.file}`),
            ...(content.questions.dark ?? []).map((one) => `    ${++number}. ${one.ask}`),
          ].join("\n"),
        ]
      : []),
    ...(notLooked.length > 0 ? [`Not opened, and so not compared:\n${missed.join("\n")}`] : []),
    ...(heldText(held).length > 0 ? [heldText(held).join("\n")] : []),
    `When a page was taken for the wrong recipe, write the right one into ${paths.project}: { "kinds": { "/address": "list" } }\nA no is something to change, and nothing else tells you of it. Change it, then take the pictures again: \`livery look\`${which.length > 0 ? ". Without an address it takes one page of every kind, in light and in the dark" : ""}.`,
  ].join("\n\n");
}
