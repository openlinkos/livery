// What the site says: the output of a command that it shows, and the words that it never uses.
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { components, tokenRoleNames, tokenRoles } from "@openlinkos/livery-spec";
import { expect, test } from "vitest";
import { inEnglish, memoryOf, unitsOf } from "../plugins/translations.ts";
import { titlesOfDocuments } from "../src/docs/chinese.ts";
import { neverInChinese, roleInChinese } from "../src/docs/tokens.zh.ts";
import { code, file, output } from "../src/home/check.ts";
import { answer } from "../src/start/found.ts";
import { help } from "../src/start/help.ts";
import { appearance, first, second } from "../src/start/project.ts";
import { question } from "../src/start/question.ts";
import { repository, styles } from "./site.ts";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));

test("shows what `livery check` writes about the page beside it", () => {
  const folder = mkdtempSync(join(tmpdir(), "livery-words-"));
  try {
    mkdirSync(join(folder, dirname(file)), { recursive: true });
    writeFileSync(join(folder, file), code);
    const command = join(repository, "packages/cli/bin/livery.js");
    const said = spawnSync(process.execPath, [command, "check", dirname(file)], {
      cwd: folder,
      encoding: "utf8",
    });
    expect((said.stdout + said.stderr).trim()).toBe(output.trim());
    expect(said.status).toBe(1);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("shows what `livery` says about itself", () => {
  const command = join(repository, "packages/cli/bin/livery.js");
  const said = spawnSync(process.execPath, [command], { encoding: "utf8" });
  expect((said.stdout + said.stderr).trim()).toBe(help.trim());
});

// What the page says in words, held by the same commands.
test("says of the commands what they do", async () => {
  const from = (file: string) => import(join(repository, "packages/cli/dist", file));
  const { appearanceCode } = await from("entry.js");
  for (const { name } of styles) {
    const style = `@openlinkos/livery-style-${name}`;
    const written = appearanceCode({ style, brand: false, typescript: true, like: "" });
    expect(written, "the file that `livery init` writes").toBe(appearance(name));
  }
  const [one = [], other = []] = [first, second].map((name) => appearance(name).split("\n"));
  expect(one.filter((line, at) => line !== other[at])).toHaveLength(2);

  expect(answer, `the answer to “${question}”`).toMatch(/^LiveIndicator: /);
  const { specificationFor } = await from("specification.js");
  const { pageOf, writeComponent } = await from("interface.js");
  const specification = specificationFor(undefined);
  const shares = Object.keys(components)
    .map((name) => {
      const page = readFileSync(pageOf(specification.folder, name), "utf8");
      return writeComponent(specification, name).length / page.length;
    })
    .sort((one, other) => one - other);
  const middle = shares[Math.floor(shares.length / 2)];
  expect(middle, "an answer is about a fifth of a page").toBeGreaterThan(0.17);
  expect(middle, "an answer is about a fifth of a page").toBeLessThan(0.23);

  const code = globSync("pages/src/console/**/*.{ts,tsx}", { cwd: repository });
  const lines = code.map((file) => readFileSync(join(repository, file), "utf8").split("\n").length);
  expect(lines.reduce((sum, count) => sum + count)).toBeGreaterThan(11_000);
});

test("starts with a page that passes `livery check`", () => {
  const folder = mkdtempSync(join(tmpdir(), "livery-start-"));
  try {
    for (const name of ["Backups.tsx", "Backups.zh.tsx", "useBackups.ts"]) {
      copyFileSync(join(repository, "site/src/start", name), join(folder, name));
    }
    writeFileSync(join(folder, "Appearance.tsx"), appearance("nacre"));
    const command = join(repository, "packages/cli/bin/livery.js");
    const said = spawnSync(process.execPath, [command, "check", folder], { encoding: "utf8" });
    expect([said.stdout + said.stderr, said.status]).toEqual([expect.any(String), 0]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("calls a document in the list beside it what it calls itself", () => {
  // A document that only those read who work on Livery is in English, and has no page here.
  const inChinese = Object.keys(titlesOfDocuments).flatMap((id) => {
    const page = join(dist, "zh-CN/spec", `${id}.md`);
    return existsSync(page) ? [[id, /^# (.+)$/m.exec(readFileSync(page, "utf8"))?.[1]]] : [];
  });
  expect(inChinese.length).toBeGreaterThan(8);
  expect(Object.fromEntries(inChinese)).toEqual(
    Object.fromEntries(inChinese.map(([id = ""]) => [id, titlesOfDocuments[id]])),
  );
});

// See "Words" in DESIGN.md.
const never =
  /\b(seamless(ly)?|powerful(ly)?|robust(ly|ness)?|leverag(e|es|ed|ing)|empower\w*|unlock(s|ed|ing)? (the|your|new)|effortless(ly)?|cutting-edge|whether you['’]re)\b|\bnot just\b[^.]*\bbut\b|赋能|助力|一站式|全方位|无缝|极致|轻松|变得简单|值得一提的是|总的来说/giu;
const pictures = /\p{Emoji_Presentation}|\u{fe0f}/gu;
const loud = /[A-Za-z]!(?=\s|$)|！/g;

/** A word in quotation marks is spoken about: the specification says which it does not want. */
const quoted = /"[^"\s]+"|“[^”\s]+”|「[^」\s]+」/g;

/** What one reads on a page, without its code. */
const textOf = (html: string) =>
  (/<div id="root"[^>]*>(.*)<\/div>/s.exec(html)?.[1] ?? "")
    .replace(/<(pre|code|svg)\b.*?<\/\1>/gs, " ")
    .replace(/<[^>]*>/g, " ")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replace(quoted, " ")
    .replaceAll("&amp;", "&");

test("uses no word of advertising, in either language", () => {
  // The screens are a product with words of its own.
  const pages = globSync("{en,zh-CN}/**/*.html", { cwd: dist }).filter(
    (page) => !/\/(still|pages\/console)\//.test(page),
  );
  expect(pages.length).toBeGreaterThan(150);
  const found = pages.flatMap((page) => {
    const text = textOf(readFileSync(join(dist, page), "utf8"));
    return [never, pictures, loud].flatMap((words) =>
      [...text.matchAll(words)].map(
        ({ index, 0: word }) =>
          `${page}: ${text.slice(Math.max(0, index - 40), index + 40)} (${word})`,
      ),
    );
  });
  expect(found).toEqual([]);
});

test("says in Chinese what each token is for", () => {
  const missing = tokenRoleNames.filter(
    (role) => !/\p{Script=Han}/u.test(roleInChinese(role) ?? ""),
  );
  expect(missing).toEqual([]);
  const never = Object.values<{ readonly never?: string }>(tokenRoles).flatMap(({ never }) =>
    never && !/\p{Script=Han}/u.test(neverInChinese(never) ?? "") ? [never] : [],
  );
  expect(never).toEqual([]);
});

// A document is written in English, and its Chinese is found by the English words. What has been
// changed there is in English on the Chinese page until it is translated again.
test("has the Chinese for everything that the documents say", () => {
  const files = globSync("docs/{components,spec}/*.md", { cwd: repository });
  const missing = files.flatMap((file) => {
    if (inEnglish.includes(file)) return [];
    const memory = memoryOf(file);
    return unitsOf(readFileSync(join(repository, file), "utf8"))
      .filter((unit) => memory[unit] === undefined)
      .map((unit) => `${file}: ${unit}`);
  });
  expect(missing, "see `Translations` in site/README.md").toEqual([]);
});

test("says a word with two meanings as each document means it", () => {
  expect(memoryOf("docs/spec/tokens.md")).toMatchObject({ Space: "间距", Type: "字体" });
  expect(memoryOf("docs/components/button.md")).toMatchObject({ Space: "空格键", Type: "类型" });
});

test("calls a heading in Chinese the same where it is linked", () => {
  const links = /\[([^\]]+)\]\(#([^)]+)\)/g;
  const others = globSync("docs/{components,spec}/*.md", { cwd: repository }).flatMap((file) => {
    if (inEnglish.includes(file)) return [];
    const memory = memoryOf(file);
    const text = readFileSync(join(repository, file), "utf8");
    const heads = [...text.matchAll(/^#{2,3} (.+)$/gm)].map(([, head = ""]) => head);
    return unitsOf(text).flatMap((unit) => {
      const inChinese = [...(memory[unit] ?? "").matchAll(links)];
      return [...unit.matchAll(links)].flatMap(([, name = "", to], index) => {
        const [, said = "", at] = inChinese[index] ?? [];
        const isHead = heads.includes(name) && at === to;
        return isHead && said !== memory[name]
          ? [`${file}: ${memory[name]}, linked as ${said}`]
          : [];
      });
    });
  });
  expect(others).toEqual([]);
});

test("says on the first page about a style as much as on its own", () => {
  for (const language of ["en", "zh-CN"]) {
    const text = (path: string) => readFileSync(join(dist, language, `${path}.md`), "utf8");
    const old = language === "en" ? "changed since" : "之后";
    for (const { name, title } of styles) {
      const row = text("start")
        .split("\n")
        .find((line) => /^- \*\*(Style|风格)/.test(line) && line.includes(title));
      const own = text(`styles/${name}`)
        .split("\n")
        .find((line) => /^- \*\*.+\*\*.+[\d,]{4}/.test(line));
      const counts = /\d+,\d{3}/g;
      expect(row?.match(counts)).toEqual(own?.match(counts));
      expect(row?.includes(old), `${title}, ${language}`).toBe(own?.includes(old));
    }
  }
});

/** The documents are at the top: the server sends them to whoever wants no other language. */
const isThere = (address: string) =>
  existsSync(join(dist, "en", address)) || existsSync(join(dist, address));
/** The file that the server sends for a page in one language. */
const textFor = (page: string) => {
  const name = page.replace(/\.html$/, ".md");
  return join(dist, existsSync(join(dist, name)) ? name : name.replace(/^(en|zh-CN)\//, ""));
};

test("has every page as text, in both languages", () => {
  const pages = globSync("{en,zh-CN}/**/*.html", { cwd: dist }).filter(
    (page) => !/\/still\/|\/lost\.html$/.test(page),
  );
  for (const page of pages) {
    const text = readFileSync(textFor(page), "utf8");
    const [title = ""] = /^# .+$/m.exec(text) ?? [];
    expect(title, page).not.toBe("");
    // Nothing of the HTML is left in it, outside of code.
    const words = text.replace(/^```.*?^```$/gms, "").replace(/`[^`\n]*`/g, "");
    expect(words, page).not.toMatch(
      /<\/?(div|span|p|section|svg)\b|&(amp|lt|quot|#x27);|\bundefined\b/,
    );
    expect(words.replace(quoted, " ").match(never) ?? [], page).toEqual([]);
  }
});

test("lists in /llms.txt what there is to read, and all of it is there", () => {
  const list = readFileSync(join(dist, "llms.txt"), "utf8");
  const addresses = [...list.matchAll(/\]\(https:\/\/livery\.openlinkos\.com(\/[^)]*)\)/g)];
  const names = addresses.map(([, address = ""]) => address);
  expect(names.length).toBeGreaterThan(140);
  expect(names.filter((name) => !isThere(name))).toEqual([]);
});

test("leads from a text only to what there is", () => {
  const texts = globSync("en/**/*.md", { cwd: dist });
  const lost = texts.flatMap((name) => {
    const words = readFileSync(join(dist, name), "utf8").replace(/^```.*?^```$/gms, "");
    return [...words.matchAll(/\]\(https:\/\/livery\.openlinkos\.com(\/[^)?#]*)[^)]*\)/g)]
      .map(([, address = ""]) => address)
      .filter((address) => {
        const file = address.replace(/^\/$/, "/index");
        return !isThere(file) && !isThere(`${file}.html`);
      })
      .map((address) => `${name}: ${address}`);
  });
  expect(lost).toEqual([]);
});
