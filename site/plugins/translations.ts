// The documents of the repository in other languages. A document is written in English and changes
// often, so its translation is not a second document: it is the Chinese for each paragraph, heading,
// entry and cell, found by the English words. What was changed in English is shown in English until
// somebody has translated it again, and `test/words.test.ts` says which that is.
import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lexer, type Token, type Tokens } from "marked";

/** `spec/tokens.json` has what only that document says, and `shared.json` what several do. */
export const folder = fileURLToPath(new URL("../translations/zh-CN/", import.meta.url));

/** A document that is there in English only: why something was decided, for those who change Livery. */
export const inEnglish: readonly string[] = ["docs/spec/decisions.md"];

const isBreak = /\s*<br\s*\/?>\s*/;

/** The pieces that are translated each for itself: the lines of a cell. */
export const piecesOf = (text: string): readonly string[] => text.trim().split(isBreak);

/** Names, code and figures are the same in every language. */
export function hasWords(text: string): boolean {
  const plain = text.replace(/`[^`]*`/g, "").replace(/\]\([^)]*\)/g, "]");
  return /\p{Letter}{2,}/u.test(plain.replace(/\b[A-Z][a-z]+(?:[A-Z][a-z]*)+\b/g, ""));
}

/** The column of a table that says what a component writes in English. It does so in any language. */
export const isQuoted = ({ header }: Tokens.Table, column: number): boolean =>
  header[column]?.text === "English";

/** Everything in a document that is written for people, in its order. */
export function unitsOf(markdown: string): readonly string[] {
  const units: string[] = [];
  const add = (text: string) => units.push(...piecesOf(text).filter(hasWords));
  const walk = (tokens: readonly Token[] | undefined) => {
    for (const token of (tokens ?? []) as Tokens.Generic[]) {
      if (token.type === "heading" || token.type === "paragraph") add(token.text);
      else if (token.type === "text") add(token.text);
      else if (token.type === "blockquote") walk(token.tokens);
      else if (token.type === "list") for (const item of token.items) walk(item.tokens);
      else if (token.type === "table") {
        const table = token as Tokens.Table;
        for (const { text } of table.header) add(text);
        for (const row of table.rows) {
          for (const [column, { text }] of row.entries()) if (!isQuoted(table, column)) add(text);
        }
      }
    }
  };
  walk(lexer(markdown));
  return units;
}

type Memory = Readonly<Record<string, string>>;
/** What stands in one file of translations. */
export const ownOf = (name: string): Memory => {
  const file = join(folder, `${name}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
};

/**
 * What a document of the repository says in Chinese. `docs/spec/tokens.md` is its `file`. Where a word
 * means something else in it than in the others, its own file says so.
 */
export function memoryOf(file: string): Memory {
  return { ...ownOf("shared"), ...ownOf(file.replace(/^docs\/|\.md$/g, "")) };
}

/** The files that a translation is read from, to build again when one of them changes. */
export const memories = (): readonly string[] =>
  globSync("**/*.json", { cwd: folder }).map((name) => join(folder, name));

/** The Chinese for a paragraph or a cell, or nothing when a piece of it has none. */
export function translate(memory: Memory, text: string): string | undefined {
  const pieces = piecesOf(text).map((piece) => (hasWords(piece) ? memory[piece] : piece));
  return pieces.every((piece) => piece !== undefined) ? pieces.join("<br>") : undefined;
}

/** A whole document in Chinese, as text. What has no Chinese stays as it is. */
export function inChinese(memory: Memory, markdown: string): string {
  const say = (text: string) => translate(memory, text) ?? text;
  /** Puts the Chinese for each of these into the place where the English stands. */
  function put(raw: string, tokens: readonly Tokens.Generic[]): string {
    let rest = raw;
    let done = "";
    for (const token of tokens) {
      const written = write(token);
      const at = rest.indexOf(token.raw);
      if (at < 0) continue;
      done += rest.slice(0, at) + written;
      rest = rest.slice(at + token.raw.length);
    }
    return done + rest;
  }
  function write(token: Tokens.Generic): string {
    switch (token.type) {
      case "heading":
      case "paragraph":
      case "text":
        return token.raw.replace(token.text, () => say(token.text));
      case "blockquote":
        return put(token.raw, token.tokens ?? []);
      case "list":
        return put(token.raw, token.items);
      case "list_item":
        return put(token.raw, token.tokens ?? []);
      case "table": {
        const table = token as Tokens.Table;
        const [, lines = ""] = table.raw.split("\n");
        const row = (cells: readonly Tokens.TableCell[], isHead = false) =>
          `| ${cells
            .map(({ text }, column) => (!isHead && isQuoted(table, column) ? text : say(text)))
            .map((text) => text.replaceAll("|", "\\|"))
            .join(" | ")} |`;
        const rows = [row(table.header, true), lines, ...table.rows.map((cells) => row(cells))];
        return rows.join("\n") + /\n*$/.exec(table.raw)?.[0];
      }
      default:
        return token.raw;
    }
  }
  return put(markdown, lexer(markdown));
}
