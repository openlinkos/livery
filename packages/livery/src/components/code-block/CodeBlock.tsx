"use client";

import {
  type CodeBlockProps,
  codeBlock,
  partAttributes,
  partVariables,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useId } from "react";
import { useArrange, useMessages, useOverflowing } from "../../foundation/index.ts";
import { CopyButton } from "../copy-button/CopyButton.tsx";

export function CodeBlock(props: CodeBlockProps) {
  const { code, kind, title, ref } = withDefaults(codeBlock, props);
  const message = useMessages(codeBlock);
  const arrange = useArrange(codeBlock);
  const [scroll, overflowing] = useOverflowing("either");
  const id = useId();
  // Each line keeps its line break, so that a selection has it too.
  const lines = code.match(/[^\n]*\n|[^\n]+$/g) ?? [""];
  const name = title ? { "aria-labelledby": id } : { "aria-label": message(kind) };
  // Whoever pastes a command with a line break at its end runs it before reading it.
  const copied = kind === "command" ? code.replace(/\s+$/, "") : code;

  return (
    <figure {...rootAttributes(codeBlock, { kind })} ref={ref} {...name}>
      {arrange("root", {
        title: title && (
          <figcaption {...partAttributes(codeBlock, "title")} id={id}>
            {title}
          </figcaption>
        ),
        copy: (
          <div {...partAttributes(codeBlock, "copy")}>
            <CopyButton text={copied} label={message("copy")} />
          </div>
        ),
        scroll: (
          // What scrolls has to be reachable, or nobody without a pointer sees the end of a line.
          <pre
            {...partAttributes(codeBlock, "scroll", { overflowing })}
            {...(overflowing && { role: "region", tabIndex: 0, ...name })}
            ref={scroll}
            dir="ltr"
          >
            {arrange("scroll", {
              prompt: kind === "command" && (
                <span {...partAttributes(codeBlock, "prompt")} aria-hidden="true">
                  ${" "}
                </span>
              ),
              code: (
                <code
                  {...partAttributes(codeBlock, "code")}
                  translate="no"
                  style={
                    kind === "file"
                      ? partVariables(codeBlock, { digits: String(lines.length).length })
                      : undefined
                  }
                >
                  {kind === "command" ? copied : lines.map(toLine)}
                </code>
              ),
            })}
          </pre>
        ),
      })}
    </figure>
  );
}

const toLine = (line: string, index: number) => (
  <span key={index} {...partAttributes(codeBlock, "line")}>
    {line}
  </span>
);
