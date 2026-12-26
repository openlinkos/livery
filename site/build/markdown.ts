// A page of the site as text, for those who read without a browser. The documents of the repository
// are Markdown already. This makes it of every other page, from the HTML that the build has written,
// so that the two say the same.
import { origin } from "../plugins/documents.ts";

interface Element {
  readonly tag: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly children: Node[];
}
type Node = string | Element;

const alone = new Set(["br", "col", "hr", "img", "input", "link", "meta", "source", "wbr"]);
const signs: Readonly<Record<string, string>> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#x27;": "'",
};
const read = (text: string) =>
  text.replace(/&(amp|lt|gt|quot|#x27);/g, (sign) => signs[sign] ?? "");

/** Reads HTML as React writes it, where every element is closed. */
function parse(html: string): Element {
  const root: Element = { tag: "main", attributes: {}, children: [] };
  const open = [root];
  const pieces = html.matchAll(
    /<!--.*?-->|<\/([\w-]+)>|<([\w-]+)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*\/?>|[^<]+/gs,
  );
  for (const [piece, end, tag, given = ""] of pieces) {
    const into = open.at(-1) ?? root;
    if (end) open.pop();
    else if (tag) {
      const attributes = Object.fromEntries(
        [...given.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map(([, name = "", value = ""]) => [
          name,
          read(value),
        ]),
      );
      const element: Element = { tag, attributes, children: [] };
      into.children.push(element);
      if (!alone.has(tag)) open.push(element);
    } else if (!piece.startsWith("<!--")) into.children.push(read(piece));
  }
  return root;
}

const isElement = (node: Node): node is Element => typeof node !== "string";
const has = (node: Element, name: string) =>
  (node.attributes.class ?? "").split(" ").includes(name);

/** What says nothing without its picture, or is there to be pressed. */
const isSilent = (node: Element) =>
  ["button", "iframe", "input", "nav", "select", "svg", "textarea"].includes(node.tag) ||
  ["radiogroup", "status", "toolbar"].includes(node.attributes.role ?? "") ||
  node.attributes["aria-hidden"] === "true" ||
  "hidden" in node.attributes ||
  "data-livery-hidden" in node.attributes ||
  // Something at work. Its code stands beside it or on the page of the component.
  ["stage", "live", "shot", "palette", "ledger-show", "doc-nav", "doc-here", "doc-tools"].some(
    (name) => has(node, name),
  );

const partOf = (node: Element) => node.attributes["data-livery"] ?? "";
const plain = (node: Node): string => (isElement(node) ? node.children.map(plain).join("") : node);

function* inside(node: Element): Generator<Element> {
  for (const child of node.children) {
    if (!isElement(child)) continue;
    yield child;
    yield* inside(child);
  }
}
const find = (node: Element, is: (one: Element) => boolean) => [...inside(node)].filter(is);

const blocks =
  /^(article|aside|blockquote|dd|div|dl|dt|figure|footer|h[1-6]|header|li|main|ol|p|pre|section|table|ul)$/;
const isBlock = (node: Node) => isElement(node) && blocks.test(node.tag);

/** Where a link leads for somebody who reads text: to the text of that page. */
function hrefOf(href: string, isPage: (path: string) => boolean): string {
  if (!href.startsWith("/")) return href;
  const [, path = "", rest = ""] = /^([^?#]*)(.*)$/.exec(href) ?? [];
  const isRead = isPage(path);
  const place = /#.*$/.exec(rest)?.[0] ?? "";
  return `${origin}${isRead ? `${path === "/" ? "/index" : path}.md${place}` : path + rest}`;
}

/** Writes the HTML of a page as Markdown. `isPage` knows which addresses lead to pages of the site. */
export function markdownOf(html: string, isPage: (path: string) => boolean): string {
  const [, main = ""] = /<main[^>]*>(.*)<\/main>/s.exec(html) ?? [];

  /** What stands in one line. */
  const line = (nodes: readonly Node[]) => said(nodes).replace(/\s+/g, " ").trim();
  function said(nodes: readonly Node[]): string {
    const words = nodes.map((node) => {
      if (!isElement(node)) return node;
      if (isSilent(node)) return "";
      const text = line(node.children);
      if (text === "") return "";
      if ("data-label" in node.attributes) return `${text}:`;
      switch (node.tag) {
        case "a": {
          const [name] = find(node, ({ tag }) => tag === "strong");
          const to = hrefOf(node.attributes.href ?? "", isPage);
          if (!name) return `[${text}](${to})`;
          const title = line(name.children);
          return `[${title}](${to})${text.replace(`**${title}**`, "").replace(/^\s*(?=\S)/, ": ")}`;
        }
        case "strong":
        case "b":
          return `**${text}**`;
        case "s":
          return "";
        case "code":
          return `\`${plain(node)}\``;
        default:
          return isBlock(node) ? ` ${text} ` : said(node.children);
      }
    });
    // What stands beside something else on the page is a word of its own in the text.
    return words.reduce((text, word, index) => {
      const isApart = isElement(nodes[index] ?? "") && isElement(nodes[index - 1] ?? "");
      return text + (isApart && word ? " " : "") + word;
    }, "");
  }

  function table(node: Element): string {
    const rows = find(node, ({ tag }) => tag === "tr").map((row) =>
      row.children
        .filter(isElement)
        .map((cell) => line(cell.children).replaceAll("|", "\\|") || " "),
    );
    const [head = [], ...body] = rows;
    const written = (cells: readonly string[]) => `| ${cells.join(" | ")} |`;
    return [written(head), written(head.map(() => "---")), ...body.map(written)].join("\n");
  }

  function figure(node: Element): string | undefined {
    const [title] = find(node, ({ tag }) => tag === "figcaption");
    const above = title ? `${line(title.children)}:\n\n` : "";
    if (partOf(node) === "code-block") {
      const [code] = find(node, (one) => partOf(one) === "code-block.code");
      const kind = node.attributes["data-kind"] === "command" ? "sh" : "";
      return code && `${above}\`\`\`${kind}\n${plain(code).trimEnd()}\n\`\`\``;
    }
    if (partOf(node) === "diff") {
      const lines = find(node, (one) => /^diff\.(line|deletion|insertion)$/.test(partOf(one)));
      const text = lines.map((one) => {
        const sign = { "diff.deletion": "-", "diff.insertion": "+" }[partOf(one)] ?? " ";
        const [words] = find(one, (part) => partOf(part) === "diff.text");
        return sign + (words ? plain(words).replace(/\n$/, "") : "");
      });
      return `${above}\`\`\`diff\n${text.join("\n")}\n\`\`\``;
    }
    return undefined;
  }

  function* write(nodes: readonly Node[]): Generator<string> {
    let waiting: Node[] = [];
    const flush = function* () {
      const text = line(waiting);
      waiting = [];
      if (text) yield text;
    };
    for (const node of nodes) {
      if (!isElement(node) || !isBlock(node)) {
        // What wraps a block is none itself, and what is in it is written like everything else.
        if (
          isElement(node) &&
          !isSilent(node) &&
          find(node, isBlock).length > 0 &&
          node.tag !== "a"
        ) {
          yield* flush();
          yield* write(node.children);
        } else waiting.push(node);
        continue;
      }
      if (isSilent(node)) continue;
      yield* flush();
      if (/^h[1-6]$/.test(node.tag))
        yield `${"#".repeat(Number(node.tag[1]))} ${line(node.children)}`;
      else if (node.tag === "p") yield* [line(node.children)].filter(Boolean);
      else if (node.tag === "ul" || node.tag === "ol") {
        const entries = node.children.filter(isElement).map((entry) => line([entry]));
        const list = entries.filter(Boolean).map((entry, index) => {
          return node.tag === "ol" ? `${index + 1}. ${entry}` : `- ${entry}`;
        });
        if (list.length > 0) yield list.join("\n");
      } else if (node.tag === "dl") {
        const facts = find(node, ({ children }) =>
          children.some((one) => isElement(one) && one.tag === "dt"),
        );
        const partIn = (fact: Element, tag: string) =>
          line(fact.children.filter((one) => isElement(one) && one.tag === tag));
        yield facts.map((fact) => `- **${partIn(fact, "dt")}**: ${partIn(fact, "dd")}`).join("\n");
      } else if (node.tag === "table") yield table(node);
      else if (node.tag === "pre") yield `\`\`\`\n${plain(node).trimEnd()}\n\`\`\``;
      else {
        const drawn = node.tag === "figure" ? figure(node) : undefined;
        if (drawn) yield drawn;
        else yield* write(node.children);
      }
    }
    yield* flush();
  }

  return `${[...write(parse(main).children)].filter(Boolean).join("\n\n")}\n`;
}
