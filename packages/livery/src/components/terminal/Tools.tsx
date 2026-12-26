import { terminal as definition, partAttributes } from "@openlinkos/livery-spec/runtime";
import type { Terminal as XTerm } from "@xterm/xterm";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { isOfInputMethod, useArrange, useMessages } from "../../foundation/index.ts";
import { IconButton } from "../icon-button/IconButton.tsx";
import { SearchInput } from "../search-input/SearchInput.tsx";
import { Finder, type Found } from "./finder.ts";
import { isFind } from "./keys.ts";

export interface Finding {
  readonly isOpen: boolean;
  /** How often a person has asked for the field. */
  readonly asked: number;
  readonly words: string;
  readonly found: Found;
  readonly search: (words: string) => void;
  readonly step: (by: 1 | -1) => void;
  readonly end: () => void;
  readonly begin: () => void;
  /** For whatever the terminal stands in: the keys that begin it. */
  readonly onKeyDown: (event: KeyboardEvent) => void;
}

const nothing: Found = { count: 0, current: 0 };

/** Finds words in a terminal, while a person does. */
export function useFinding(terminal: XTerm | undefined, locked: boolean): Finding {
  const [isOpen, setOpen] = useState(false);
  const [asked, setAsked] = useState(0);
  const [words, setWords] = useState("");
  const [found, setFound] = useState(nothing);
  const finder = useRef<Finder>(undefined);
  const latest = useRef(words);

  useEffect(() => {
    if (!terminal || !isOpen) return;
    const made = new Finder(terminal, (found) =>
      setFound((before) =>
        before.count === found.count && before.current === found.current ? before : found,
      ),
    );
    finder.current = made;
    if (latest.current) made.search(latest.current);
    return () => {
      finder.current = undefined;
      made.dispose();
    };
  }, [terminal, isOpen]);

  const begin = () => {
    setOpen(true);
    setAsked(asked + 1);
  };
  return {
    isOpen,
    asked,
    words,
    found,
    search: (next) => {
      latest.current = next;
      setWords(next);
      finder.current?.search(next);
    },
    step: (by) => finder.current?.step(by),
    begin,
    end: () => {
      setOpen(false);
      setFound(nothing);
      // The field goes away.
      terminal?.focus();
    },
    onKeyDown: (event) => {
      if (isOfInputMethod(event) || !isFind(event, locked)) return;
      event.preventDefault();
      begin();
    },
  };
}

interface ToolsProps {
  readonly finding: Finding;
  /** What stands in the line while nobody is finding. */
  readonly hint?: ReactNode;
}

/** The line in which a person finds something. */
export function Tools({ finding, hint }: ToolsProps) {
  const { isOpen, asked, words, found, search, step, end } = finding;
  const message = useMessages(definition);
  const arrange = useArrange(definition);
  const line = useRef<HTMLDivElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: asked for again, it gets the focus again
  useEffect(() => {
    // What was looked for last is there, and goes with the first key.
    if (isOpen) line.current?.querySelector("input")?.select();
  }, [isOpen, asked]);
  const press = (event: KeyboardEvent) => {
    if (isOfInputMethod(event)) return;
    if (event.key === "Escape") {
      // Neither the field nor a dialog around it gets it.
      event.preventDefault();
      event.stopPropagation();
      end();
    } else if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      // It begins at the newest, and goes on from there.
      step(event.shiftKey ? 1 : -1);
    }
  };
  const none = found.count === 0;
  return (
    <div {...partAttributes(definition, "tools")} ref={line} onKeyDownCapture={press}>
      {arrange("tools", {
        hint,
        find: isOpen && (
          <span {...partAttributes(definition, "find")}>
            <SearchInput
              label={message("find")}
              placeholder={message("find")}
              value={words}
              onValueChange={search}
            />
          </span>
        ),
        // It is there before it has something to say, or nobody hears that.
        found: isOpen && (
          <span role="status">
            {words !== "" && (
              <span {...partAttributes(definition, "found")}>
                {none ? message("noMatch") : message("found", { ...found })}
              </span>
            )}
          </span>
        ),
        previous: isOpen && (
          <IconButton
            icon="chevron-up"
            emphasis="quiet"
            label={message("previous")}
            disabled={none}
            onPress={() => step(-1)}
          />
        ),
        next: isOpen && (
          <IconButton
            icon="chevron-down"
            emphasis="quiet"
            label={message("next")}
            disabled={none}
            onPress={() => step(1)}
          />
        ),
        end: isOpen && (
          <IconButton icon="close" emphasis="quiet" label={message("endFind")} onPress={end} />
        ),
        begin: !isOpen && <FindButton finding={finding} />,
      })}
    </div>
  );
}

/** The control that begins it. */
export function FindButton({ finding }: { readonly finding: Finding }) {
  const message = useMessages(definition);
  return (
    <IconButton icon="search" emphasis="quiet" label={message("find")} onPress={finding.begin} />
  );
}
