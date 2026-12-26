import { Code, CodeBlock, Link } from "@openlinkos/livery";
import { Fragment, type ReactNode, useEffect } from "react";
import { useLooks } from "../looks.ts";
import type { Element, Node } from "../tree.ts";
import { copy, useWords } from "../words.ts";
import { Columns } from "./Columns.tsx";
import "./prose.css";
import type { Place } from "./Here.tsx";

const words = copy(
  { wrong: "Not like this", table: "Table" },
  { wrong: "不要这样写", table: "表格" },
);

const textOf = (node: Node): string =>
  typeof node === "string" ? node : node[2].map(textOf).join("");

/** The headings of the second level, for the list of what is on a page. */
export const placesIn = (nodes: readonly Node[], lang = "en"): readonly Place[] =>
  nodes.flatMap((node) => {
    const id = node[0] === "h2" && typeof node !== "string" ? node[1]?.id : undefined;
    return id ? [{ id, title: textOf(node), lang }] : [];
  });

const codeOf = (node: Element) => textOf(node).replace(/\n$/, "");

function Block({ node }: { readonly node: Element }) {
  const { wrong } = useWords(words);
  const [language, isWrong] = (node[1]?.kind ?? "").split(" ");
  return (
    <CodeBlock
      code={codeOf(node)}
      kind={language === "sh" ? "command" : "file"}
      {...(isWrong === "wrong" && { title: wrong })}
    />
  );
}

/** The rows of a table, each as its cells. */
const rowsOf = (node: Node): readonly (readonly Element[])[] => {
  if (typeof node === "string") return [];
  const [tag, , content] = node;
  return tag === "tr"
    ? [content.filter((one): one is Element => typeof one !== "string")]
    : content.flatMap(rowsOf);
};

/** A table of a document. Its first row says what stands in the columns. */
function Table({ node, show }: { readonly node: Element; readonly show?: Show | undefined }) {
  const { table } = useWords(words);
  const [heads = [], ...rows] = rowsOf(node);
  const within = ([, attributes, content]: Element) => {
    if (content.length === 0) return "";
    const said = content.map((one, index) => write(one, index, show));
    // A word that is quoted from the other language.
    return attributes?.lang ? <span lang={attributes.lang}>{said}</span> : said;
  };
  return (
    <Columns
      label={table}
      heads={heads.map((head) => ({ name: textOf(head), shown: within(head) }))}
      rows={rows.map((cells) => cells.map(within))}
    />
  );
}

/** Shows a block of code that has a name. */
type Show = (example: string, code: string) => ReactNode;

function write(node: Node, key: number, show?: Show): ReactNode {
  if (typeof node === "string") {
    // A line may end after a Chinese comma, also when a name follows that is kept whole.
    const mayEnd = /[、，：；]$/.test(node);
    return (
      <Fragment key={key}>
        {node}
        {mayEnd && <wbr />}
      </Fragment>
    );
  }
  const [Tag, attributes, content] = node;
  const children = content.map((one, index) => write(one, index, show));
  switch (Tag) {
    case "a": {
      const href = attributes?.href ?? "";
      return (
        <Link key={key} href={href} external={/^\w+:/.test(href)}>
          {children}
        </Link>
      );
    }
    case "code": {
      const text = textOf(node);
      if (text.length > 36) return <Code key={key}>{text}</Code>;
      return (
        <span key={key} className="whole">
          <Code>{text}</Code>
        </span>
      );
    }
    case "pre":
      return attributes?.example && show ? (
        <Fragment key={key}>{show(attributes.example, codeOf(node))}</Fragment>
      ) : (
        <Block key={key} node={node} />
      );
    case "table":
      return <Table key={key} node={node} show={show} />;
    case "br":
    case "hr":
      return <Tag key={key} />;
    default:
      return (
        <Tag key={key} id={attributes?.id} lang={attributes?.lang}>
          {children}
        </Tag>
      );
  }
}

interface ProseProps {
  readonly nodes: readonly Node[];
  readonly language?: string;
  readonly show?: Show;
}

/** A document of the repository, or a part of one. */
export function Prose({ nodes, language = "en", show }: ProseProps) {
  const { hash } = useLooks().place;
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
  }, [hash]);
  return (
    <div className="prose" lang={language} dir="ltr">
      {nodes.map((node, index) => write(node, index, show))}
    </div>
  );
}
