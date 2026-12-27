import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { openBrowser, runningOf } from "./browser.ts";
import { content, type Question } from "./content.ts";
import { explore, missing } from "./explore.ts";
import { Pictures, type Side } from "./picture.ts";
import { type Lock, paths, readProject, writeIgnore } from "./project.ts";
import { routesOf } from "./routes.ts";
import { UserError } from "./say.ts";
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
  kind: string;
  window?: Buffer;
  phone?: Buffer;
}
export interface Compared {
  name: string;
  kind: string;
  /** The page of the style beside it, or nothing when the style has no picture of this kind. */
  beside?: string;
  pictures: { at: Question["at"]; file: string; questions: string[] }[];
}
export interface Looked {
  pages: Compared[];
  notLooked: { what: string; why: string }[];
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
  const taken = new Map<string, Taken>();
  const kinds = new Set<string>();

  const browser = await openBrowser(root);
  try {
    const running = await runningOf(root, options.url, project);
    try {
      const { notLooked } = await explore({
        browser,
        url: running.url,
        routes: routesOf(root, lock.source, [lock.path]),
        still: true,
        ...(project.signIn && { signIn: project.signIn }),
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
            if (which.length === 0 && kinds.has(kind)) return;
            kinds.add(kind);
            one = { name: key, kind };
            taken.set(key, one);
          }
          await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
          await drawn(page);
          one[device.phone ? "phone" : "window"] = await page.screenshot();
        },
      });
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
      return { pages, notLooked };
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
export function lookText({ pages, notLooked }: Looked, style: string): string {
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
  return [
    `${pages.length} ${pages.length === 1 ? "page" : "pages"} to compare. Open one picture at a time and answer its questions with yes or no, and with what you see there.`,
    ...parts,
    ...(notLooked.length > 0
      ? [
          `Not opened, and so not compared:\n${notLooked.map((one) => `- ${one.what}: ${one.why}`).join("\n")}`,
        ]
      : []),
    `A no is something to change. The command does not judge, and \`livery check\` does not know of this.\nWhen a page was taken for the wrong recipe, write the right one into ${paths.project}: { "kinds": { "/address": "list" } }`,
  ].join("\n\n");
}
