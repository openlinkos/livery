import {
  Prose,
  ProseHeading,
  ProsePicture,
  ProseTable,
} from "@openlinkos/livery-style-ledger/components/prose.tsx";
import { Callout } from "@openlinkos/livery-style-ledger/components/record.tsx";
import { lexer, type Token, type Tokens } from "marked";
import { Fragment, type ReactNode } from "react";
import type { Text } from "../model.ts";
import { imageAt } from "../sources/images.ts";
import { leadFrom } from "../sources/links.ts";
import { anchor, numberOf } from "../sources/markdown.ts";
import { exists, onGitHub } from "../sources/repository.ts";
import { Lines, syntaxOf } from "./code.tsx";
import { useAround } from "./context.tsx";

interface Way {
  /** Where a link leads. */
  lead: (href: string) => string;
  /** The folder in which a path that stands in the text is looked for. */
  folder?: string;
}

function inline(tokens: Token[] | undefined, way: Way): ReactNode {
  return tokens?.map((token, index) => {
    const key = `${index}-${token.type}`;
    switch (token.type) {
      case "strong":
        return <strong key={key}>{inline(token.tokens, way)}</strong>;
      case "em":
        return <em key={key}>{inline(token.tokens, way)}</em>;
      case "br":
        return <br key={key} />;
      case "codespan": {
        const words = (token as Tokens.Codespan).text;
        // The path of a file is a link to it.
        const path = way.folder && /^[\w-]+\/[\w.-]+\.\w+$/.test(words) && `${way.folder}/${words}`;
        const code = <code>{words}</code>;
        return path && exists(path) ? (
          <a key={key} href={onGitHub(path)}>
            {code}
          </a>
        ) : (
          <Fragment key={key}>{code}</Fragment>
        );
      }
      case "link": {
        const link = token as Tokens.Link;
        return (
          <a key={key} href={way.lead(link.href)}>
            {inline(link.tokens, { lead: way.lead })}
          </a>
        );
      }
      case "text":
        return (
          <Fragment key={key}>
            {(token as Tokens.Text).tokens
              ? inline((token as Tokens.Text).tokens, way)
              : (token as Tokens.Text).text}
          </Fragment>
        );
      case "escape":
        return <Fragment key={key}>{(token as Tokens.Escape).text}</Fragment>;
      default:
        return <Fragment key={key}>{token.raw}</Fragment>;
    }
  });
}

function Table({ token, way, label }: { token: Tokens.Table; way: Way; label: string }) {
  const stacks = token.header.length > 3;
  // Without a word over it, the first column names the rows.
  const named = token.header[0]?.text === "";
  return (
    <ProseTable label={label} stacks={stacks}>
      <thead>
        <tr>
          {token.header.map((cell) =>
            cell.text ? (
              <th key={cell.text} scope="col">
                {inline(cell.tokens, way)}
              </th>
            ) : (
              <td key="corner" />
            ),
          )}
        </tr>
      </thead>
      <tbody>
        {token.rows.map((row, index) => (
          <tr key={`${index}-${row[0]?.text}`}>
            {row.map((cell, column) =>
              named && column === 0 ? (
                <th key={column} scope="row">
                  {inline(cell.tokens, way)}
                </th>
              ) : (
                <td
                  key={column}
                  data-label={
                    (stacks && column > 1 && cell.text && token.header[column]?.text) || undefined
                  }
                >
                  {inline(cell.tokens, way)}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </ProseTable>
  );
}

function blocks(tokens: Token[], way: Way, label: string): ReactNode {
  let title = label;
  return tokens.map((token, index) => {
    const key = `${index}-${token.type}`;
    switch (token.type) {
      case "heading": {
        const heading = token as Tokens.Heading;
        title = heading.text;
        const level = Math.min(4, Math.max(2, heading.depth)) as 2 | 3 | 4;
        return (
          <ProseHeading key={key} level={level} id={anchor(heading.text)}>
            {inline(heading.tokens, { ...way, lead: (href) => href })}
          </ProseHeading>
        );
      }
      case "paragraph": {
        const [first, ...rest] = token.tokens ?? [];
        const picture = first?.type === "image" && rest.length === 0 && (first as Tokens.Image);
        const image = picture && imageAt.get(way.lead(picture.href));
        if (image)
          return (
            <ProsePicture
              key={key}
              src={image.to}
              alt={picture.text}
              width={image.width}
              height={image.height}
            />
          );
        return <p key={key}>{inline(token.tokens, way)}</p>;
      }
      case "text":
        return <Fragment key={key}>{inline(token.tokens ?? [token], way)}</Fragment>;
      case "blockquote":
        return <blockquote key={key}>{blocks(token.tokens ?? [], way, title)}</blockquote>;
      case "list": {
        const list = token as Tokens.List;
        let last = Number(list.start || 1) - 1;
        const items = list.items.map((item, at) => {
          const number = (list.ordered && numberOf(item)) || last + 1;
          // The browser counts on by itself. A list that goes on with another number has to say so.
          const value = list.ordered && number !== last + 1 ? number : undefined;
          last = number;
          return (
            <li key={`${at}-${item.raw.slice(0, 12)}`} value={value}>
              {blocks(item.tokens, way, title)}
            </li>
          );
        });
        return list.ordered ? (
          <ol key={key} start={list.start === 1 ? undefined : Number(list.start)}>
            {items}
          </ol>
        ) : (
          <ul key={key}>{items}</ul>
        );
      }
      case "code": {
        const code = token as Tokens.Code;
        return <Lines key={key} name="" lines={code.text} syntax={syntaxOf(code.lang)} />;
      }
      case "table":
        return <Table key={key} token={token as Tokens.Table} way={way} label={title} />;
      default:
        return null;
    }
  });
}

/** Markdown with the components of the style. Links in it lead from `file`, or are addresses already. */
export function Markdown({
  children,
  file,
  label = "",
  within = blocks,
}: {
  children: string;
  file?: string;
  /** What a table is about that stands before any heading. */
  label?: string;
  within?: (tokens: Token[], way: Way, label: string) => ReactNode;
}) {
  const { language } = useAround();
  const folder = file && /^styles\/[\w-]+/.exec(file)?.[0];
  const way: Way = {
    lead: file ? leadFrom(file, language) : (href) => href,
    ...(folder && { folder }),
  };
  return within(lexer(children), way, label);
}

/** One line of Markdown, without a paragraph around it. */
export const Line = ({ children, file }: { children: string; file?: string }) => (
  <Markdown
    file={file}
    within={(tokens, way) =>
      inline(
        tokens.flatMap((one) => (one as Tokens.Generic).tokens ?? [one]),
        way,
      )
    }
  >
    {children}
  </Markdown>
);

/** A document of the repository. When it is not in the language of the page, that is said first. */
export function Document({ text, label }: { text: Text; label?: string }) {
  const { language, words } = useAround();
  return (
    <>
      {text.behind && <Callout>{words.notice[text.behind]}</Callout>}
      <div lang={text.language === language ? undefined : text.language}>
        <Prose>
          <Markdown file={text.of} label={label}>
            {text.markdown}
          </Markdown>
        </Prose>
      </div>
    </>
  );
}
