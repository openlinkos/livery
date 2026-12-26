"use client";

import { Input } from "@base-ui/react/input";
import {
  partAttributes,
  rootAttributes,
  type SearchInputProps,
  searchInput,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { type KeyboardEvent, useContext, useImperativeHandle, useRef } from "react";
import {
  FieldContext,
  isOfInputMethod,
  pressFrame,
  useArrange,
  useControllable,
  useField,
  useKeyShortcuts,
  useMessages,
} from "../../foundation/index.ts";
import { useCommit } from "../../lists/commit.ts";
import { Icon } from "../icon/Icon.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";
import { Shortcut } from "../shortcut/Shortcut.tsx";
import { useShortcut } from "./shortcut.ts";

export function SearchInput(props: SearchInputProps) {
  const {
    value,
    defaultValue,
    onValueChange,
    onValueCommit,
    label,
    placeholder,
    shortcut,
    name,
    disabled,
    ref,
  } = withDefaults(searchInput, props);
  const message = useMessages(searchInput);
  const inField = useContext(FieldContext) !== undefined;
  const ownLabel = label ?? (inField ? undefined : message("search"));
  const { required, invalid } = useField("SearchInput", ownLabel);
  const arrange = useArrange(searchInput);
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);
  useShortcut(shortcut, input);
  const spokenKeys = useKeyShortcuts(shortcut);
  const [words, setWords] = useControllable(value, defaultValue ?? "", onValueChange);
  const commit = useCommit(words, onValueCommit);

  const clear = () => {
    setWords("");
    commit.now("");
    input.current?.focus();
  };
  const press = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter and Escape also end the composing of a Chinese or Japanese word.
    if (isOfInputMethod(event)) return;
    if (event.key === "Enter") commit.now(words);
    if (event.key === "Escape" && words !== "") {
      event.preventDefault();
      event.stopPropagation();
      clear();
    }
  };

  return (
    <div
      {...rootAttributes(searchInput, { disabled, required, invalid })}
      onPointerDown={pressFrame}
    >
      {arrange("root", {
        icon: (
          <span {...partAttributes(searchInput, "icon")}>
            <Icon name="search" />
          </span>
        ),
        control: (
          <Input
            {...partAttributes(searchInput, "control")}
            ref={input}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label={ownLabel}
            aria-keyshortcuts={spokenKeys}
            placeholder={placeholder}
            name={name}
            value={words}
            required={required}
            disabled={disabled}
            onValueChange={(next) => {
              setWords(next);
              commit.soon();
            }}
            {...commit.composition}
            onKeyDown={press}
          />
        ),
        shortcut: shortcut && words === "" && (
          // The control says it, so it is not read a second time.
          <span {...partAttributes(searchInput, "shortcut")} aria-hidden="true">
            <Shortcut keys={shortcut} />
          </span>
        ),
        clear: words !== "" && !disabled && (
          <span {...partAttributes(searchInput, "clear")}>
            <IconButton icon="close" emphasis="quiet" label={message("clear")} onPress={clear} />
          </span>
        ),
      })}
    </div>
  );
}
