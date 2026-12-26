import { readFileSync } from "node:fs";
import { posix, relative, resolve } from "node:path";
import { Lexer, lexer, type Token, type Tokens } from "marked";
import type { Plugin } from "vite";
import type { Attributes, Element, Node, Tag } from "../src/tree.ts";
import {
  hasWords,
  inChinese,
  inEnglish,
  isQuoted,
  memories,
  memoryOf,
  translate,
} from "./translations.ts";

/** Where the site is, for a text that is read somewhere else. */
export const origin = "https://livery.openlinkos.com";

/** Where a file of the repository is read when the site does not have it. */
const repository = "https://github.com/openlinkos/livery/blob/main/";

/** The address on the site of a document of the repository, such as `docs/spec/tokens.md`. */
export function addressOf(file: string): string {
  if (/^site\/src\/content\/agents\.[\w-]+\.md$/.test(file)) return "/agents";
  const [, folder, name] = /^docs\/(spec|components)\/([\w-]+)\.md$/.exec(file) ?? [];
  if (folder) return name === "README" ? `/${folder}` : `/${folder}/${name}`;
  if (file === "docs/spec" || file === "docs/components") return file.replace("docs", "");
  if (file === "pages/README.md") return "/pages/console";
  const [, style] = /^styles\/([\w-]+)\/DESIGN\.md$/.exec(file) ?? [];
  return style ? `/styles/${style}` : repository + file;
}

/** The same as GitHub makes them, because the documents link to these. */
const slug = (words: string) =>
  words
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");

const plain = (nodes: readonly Node[]): string =>
  nodes.map((node) => (typeof node === "string" ? node : plain(node[2]))).join("");

function written(text: string): string {
  const signs: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };
  return text.replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => signs[name] ?? "");
}

type Language = "en" | "zh-CN";

/** Reads one document. `file` is its path in the repository, and its links are read from there. */
export function treeOf(file: string, text: string, language: Language = "en"): readonly Node[] {
  const ids = new Map<string, number>();
  const memory = language === "en" ? undefined : memoryOf(file);

  function hrefOf(href: string): string {
    if (/^(\w+:|#)/.test(href)) return href;
    const [path = "", place] = href.split("#");
    const target = posix.normalize(posix.join(posix.dirname(file), path));
    return addressOf(target) + (place ? `#${place}` : "");
  }

  const all = (tokens: readonly Token[] | undefined): readonly Node[] =>
    (tokens ?? []).flatMap((token) => one(token as Tokens.Generic));
  const element = (tag: Tag, children: readonly Node[]): Element => [tag, null, children];
  /** What stands in an element, in the language of the reader or, where nobody has written that, in English. */
  function said(tag: Tag, { text, tokens }: Said, id?: string, isKept = false): Element {
    const isForAll = !memory || isKept || !hasWords(text);
    const chinese = isForAll ? undefined : translate(memory, text);
    const children = all(chinese === undefined ? tokens : Lexer.lexInline(chinese));
    const about = {
      ...(id !== undefined && { id }),
      ...((isKept ? memory && hasWords(text) : !isForAll && chinese === undefined) && {
        lang: "en",
      }),
    };
    return [tag, Object.keys(about).length > 0 ? about : null, children];
  }

  let count = 0;
  /** The examples have the names that scripts/snippets.ts gives them. */
  function code(kind: string | undefined): Attributes | null {
    if (kind !== "tsx") return kind ? { kind } : null;
    return { kind, example: `${posix.basename(file, ".md")}-${++count}` };
  }

  function one(token: Tokens.Generic): readonly Node[] {
    switch (token.type) {
      case "space":
      case "def":
        return [];
      case "text":
      case "escape":
        // The line of an entry, and not a piece of a paragraph.
        if (memory && token.tokens && hasWords(token.text)) {
          const chinese = translate(memory, token.text);
          return chinese === undefined
            ? [["span", { lang: "en" }, all(token.tokens)]]
            : all(Lexer.lexInline(chinese));
        }
        return token.tokens ? all(token.tokens) : [written(token.text)];
      case "br":
        return [["br", null, []]];
      case "hr":
        return [["hr", null, []]];
      case "codespan":
        return [["code", null, [token.text]]];
      case "code":
        return [["pre", code(token.lang), [token.text]]];
      case "em":
      case "strong":
      case "blockquote":
        return [element(token.type, all(token.tokens))];
      case "paragraph":
        return [said("p", token as unknown as Said)];
      case "link":
        return [["a", { href: hrefOf(token.href) }, all(token.tokens)]];
      case "heading": {
        // The same in every language, so that a link leads to its place in each.
        const id = slug(plain(all(token.tokens)));
        const before = ids.get(id) ?? 0;
        ids.set(id, before + 1);
        const tag = `h${token.depth}` as Tag;
        return [said(tag, token as unknown as Said, before ? `${id}-${before}` : id)];
      }
      case "list":
        return [
          element(
            token.ordered ? "ol" : "ul",
            token.items.map((item: Tokens.ListItem): Element => {
              // In a list of what to do and what not, which one it is.
              const [, not] = /^Do( not)? /.exec(item.text) ?? [];
              const kind = /^Do /.test(item.text) ? (not ? "not" : "do") : undefined;
              return ["li", kind ? { kind } : null, all(item.tokens)];
            }),
          ),
        ];
      case "table": {
        const table = token as Tokens.Table;
        const head = table.header.map((cell) => said("th", cell));
        const body = table.rows.map((cells) =>
          element(
            "tr",
            cells.map((cell, column) => said("td", cell, undefined, isQuoted(table, column))),
          ),
        );
        return [
          element("table", [element("thead", [element("tr", head)]), element("tbody", body)]),
        ];
      }
      case "html":
        if (/^\s*<!--/.test(token.text)) return [];
        if (/^<br\s*\/?>$/.test(token.text)) return [["br", null, []]];
        throw new Error(`${file} has HTML that the site does not know: ${token.text}`);
      default:
        throw new Error(`${file} has something that the site does not know: ${token.type}`);
    }
  }
  return all(lexer(text));
}

const headsOf = (tree: readonly Node[]) =>
  tree.flatMap((node) =>
    node[0] === "h2" && typeof node !== "string" ? [{ id: node[1]?.id, title: plain([node]) }] : [],
  );

/** A paragraph, a heading or a cell. */
interface Said {
  readonly text: string;
  readonly tokens: Token[];
}

/**
 * Markdown as modules: `tokens.md?tree` is the document, `tokens.md?tree-zh` the same in Chinese, see
 * `translations.ts`, `tokens.md?title` its title, and `tokens.md?parts` its headings of the second
 * level in both languages. Beside them the site has every document as it was written, at its address
 * with `.md` after it, for those who read without a browser.
 */
export function documents(root: string, published: readonly string[]): Plugin {
  /** Its links lead to other texts, whoever reads it and wherever. */
  const linked = (file: string, text: string) =>
    text.replace(
      /(?<=\]\()(?!\w+:|#)([^)\s#]+)(#[^)\s]*)?(?=\))/g,
      (_, path: string, place = "") => {
        const target = posix.normalize(posix.join(posix.dirname(file), path));
        const address = addressOf(target);
        const isText = published.includes(target) || /^docs\/(spec|components)$/.test(target);
        return address.startsWith("/")
          ? `${origin}${address}${isText ? ".md" : ""}${place}`
          : address + place;
      },
    );

  return {
    name: "documents",
    load: {
      filter: { id: /\.md\?(tree|tree-zh|title|parts)$/ },
      handler(id) {
        const [path = "", query] = id.split("?");
        this.addWatchFile(path);
        const file = relative(root, path).replaceAll("\\", "/");
        const isChinese = query === "tree-zh";
        if (isChinese) for (const memory of memories()) this.addWatchFile(memory);
        const text = readFileSync(path, "utf8");
        if (query === "parts") {
          for (const memory of memories()) this.addWatchFile(memory);
          const [en, zh] = [headsOf(treeOf(file, text)), headsOf(treeOf(file, text, "zh-CN"))];
          const heads = en.map(({ id, title }, place) => ({ id, en: title, zh: zh[place]?.title }));
          return { code: `export default ${JSON.stringify(heads)};`, moduleType: "js" };
        }
        const tree = treeOf(file, text, isChinese ? "zh-CN" : "en");
        const title = tree.find((node) => node[0] === "h1");
        const value = query === "title" ? plain(title ? [title] : []) : tree;
        return { code: `export default ${JSON.stringify(value)};`, moduleType: "js" };
      },
    },
    generateBundle() {
      for (const file of published) {
        const name = `${addressOf(file).slice(1)}.md`;
        const text = readFileSync(resolve(root, file), "utf8");
        const write = (fileName: string, source: string) =>
          this.emitFile({ type: "asset", fileName, source: linked(file, source) });
        // The one document that is written in both.
        if (file.endsWith(".zh-CN.md")) {
          write(`zh-CN/${name}`, text);
          continue;
        }
        write(name, text);
        // The server sends this one to those who read Chinese.
        if (/^docs\//.test(file) && !inEnglish.includes(file)) {
          write(`zh-CN/${name}`, inChinese(memoryOf(file), text));
        }
      }
    },
  };
}
