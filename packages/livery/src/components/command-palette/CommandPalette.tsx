"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { Dialog } from "@base-ui/react/dialog";
import {
  type CommandPaletteProps,
  commandPalette,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { type ReactNode, useMemo, useRef } from "react";
import { flushSync } from "react-dom";
import {
  Apart,
  HiddenText,
  isOfInputMethod,
  staysHere,
  Trigger,
  useAddress,
  useArrange,
  useControllable,
  useMessages,
} from "../../foundation/index.ts";
import { useCommit } from "../../lists/commit.ts";
import { type Found, most, pieces, prepare, search } from "../../lists/search.ts";
import { Callout } from "../callout/Callout.tsx";
import { Icon } from "../icon/Icon.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";
import { Shortcut } from "../shortcut/Shortcut.tsx";
import { Skeleton } from "../skeleton/Skeleton.tsx";
import { useOpenKeys } from "./open-keys.ts";

type Entry = CommandPaletteProps["items"][number];

export function CommandPalette(props: CommandPaletteProps) {
  const { trigger, open, defaultOpen, onOpenChange } = props;
  const [isOpen, setOpen] = useControllable(open, defaultOpen ?? false, onOpenChange);
  const [text, setText] = useControllable(
    props.search,
    props.defaultSearch ?? "",
    props.onSearchChange,
  );
  const commit = useCommit(text, props.onSearchCommit);
  const type = (next: string) => {
    setText(next);
    commit.soon();
  };
  useOpenKeys(isOpen, setOpen);
  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(next) => setOpen(next)}
      onOpenChangeComplete={(next) => {
        // Not before, or one would see the entries change while it goes.
        if (!next && text !== "") type("");
      }}
    >
      {trigger && (
        <Dialog.Trigger render={(attributes) => <Trigger {...attributes}>{trigger}</Trigger>} />
      )}
      <Dialog.Portal>
        <Dialog.Backdrop {...partAttributes(commandPalette, "scrim")} />
        <Apart>
          <Surface
            {...props}
            text={text}
            onText={type}
            composition={commit.composition}
            onClose={() => setOpen(false)}
          />
        </Apart>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** What is there while it is open. */
function Surface({
  text,
  onText,
  composition,
  onClose,
  ...props
}: Omit<CommandPaletteProps, "onClose"> & {
  readonly text: string;
  readonly onText: (text: string) => void;
  readonly composition: ReturnType<typeof useCommit>["composition"];
  readonly onClose: () => void;
}) {
  const { items, placeholder, busy, error, ref } = withDefaults(commandPalette, props);
  const message = useMessages(commandPalette);
  const arrange = useArrange(commandPalette);
  // At once and not deferred, or a fast Enter would take what an older text had found.
  const prepared = useMemo(() => prepare(items), [items]);
  const { groups, count } = useMemo(() => search(prepared, text), [prepared, text]);
  const surface = useRef<HTMLDivElement>(null);

  const says = (): ReactNode => {
    if (count > most) {
      return (
        <p {...partAttributes(commandPalette, "rest")}>{message("rest", { shown: most, count })}</p>
      );
    }
    if (count > 0) return <HiddenText>{message("count", { count })}</HiddenText>;
    if (busy) return <HiddenText>{message("loading")}</HiddenText>;
    const sought = text.trim();
    return (
      <p {...partAttributes(commandPalette, "empty")}>
        {sought ? message("noMatch", { text: sought }) : message("nothing")}
      </p>
    );
  };

  return (
    <Dialog.Popup
      {...rootAttributes(commandPalette, { busy })}
      aria-label={message("label")}
      initialFocus={() => {
        // Base UI waits for the next frame, and letters typed until then would go to the page.
        const control = surface.current?.querySelector("input");
        control?.focus();
        return control ?? true;
      }}
      ref={surface}
    >
      <Autocomplete.Root
        inline
        open
        mode="none"
        autoHighlight="always"
        keepHighlight
        items={groups}
        value={text}
        onValueChange={(next, { reason }) => {
          // A press on an entry would write its name into the input.
          if (reason === "input-change" || reason === "input-clear") onText(next);
        }}
      >
        {arrange("root", {
          field: (
            <div {...partAttributes(commandPalette, "field")}>
              {arrange("field", {
                icon: (
                  <span {...partAttributes(commandPalette, "icon")}>
                    <Icon name="search" />
                  </span>
                ),
                control: (
                  <Autocomplete.Input
                    {...partAttributes(commandPalette, "control")}
                    aria-label={message("label")}
                    placeholder={placeholder ?? message("label")}
                    enterKeyHint="go"
                    spellCheck={false}
                    {...composition}
                    onKeyDown={(event) => {
                      // Base UI takes the entry on Space while nothing is typed. With the first one
                      // always highlighted, that would do something nobody looked at.
                      const leading = event.key === " " && text === "";
                      if (leading || isOfInputMethod(event)) event.preventBaseUIHandler();
                    }}
                    ref={ref}
                  />
                ),
                indicator: busy && (
                  <span {...partAttributes(commandPalette, "indicator")} aria-hidden="true" />
                ),
                close: (
                  <IconButton
                    icon="close"
                    label={message("close")}
                    emphasis="quiet"
                    onPress={onClose}
                  />
                ),
              })}
            </div>
          ),
          list: (
            <Autocomplete.List
              {...partAttributes(commandPalette, "list")}
              aria-label={message("results")}
              aria-busy={busy || undefined}
            >
              {groups.map(({ heading, items: found }) => {
                const entries = found.map((one) => (
                  <PaletteEntry key={one.entry.id} found={one} onClose={onClose} />
                ));
                if (heading === undefined) return entries;
                return (
                  <Autocomplete.Group {...partAttributes(commandPalette, "group")} key={heading}>
                    <Autocomplete.GroupLabel {...partAttributes(commandPalette, "heading")}>
                      {heading}
                    </Autocomplete.GroupLabel>
                    {entries}
                  </Autocomplete.Group>
                );
              })}
              {busy && count === 0 && (
                <div aria-hidden="true">
                  <Skeleton shape="rows" count={3} />
                </div>
              )}
            </Autocomplete.List>
          ),
          status: <Autocomplete.Status>{says()}</Autocomplete.Status>,
          problem: error && (
            <div {...partAttributes(commandPalette, "problem")}>
              <Callout status="danger">{error}</Callout>
            </div>
          ),
          footer: (
            <div {...partAttributes(commandPalette, "footer")} aria-hidden="true">
              {(
                [
                  ["up down", "move"],
                  ["enter", "take"],
                  ["escape", "leave"],
                ] as const
              ).map(([keys, does]) => (
                <span key={does} {...partAttributes(commandPalette, "hint")}>
                  {keys.split(" ").map((key) => (
                    <Shortcut key={key} keys={key} />
                  ))}
                  {message(does)}
                </span>
              ))}
            </div>
          ),
        })}
      </Autocomplete.Root>
    </Dialog.Popup>
  );
}

interface EntryProps {
  readonly found: Found<Entry>;
  readonly onClose: () => void;
}

function PaletteEntry(props: EntryProps) {
  const { href, disabled } = props.found.entry;
  if (href === undefined || disabled) return <ActionEntry {...props} />;
  return <LinkEntry {...props} href={href} />;
}

function ActionEntry({ found, onClose }: EntryProps) {
  const { onPress, disabled = false } = found.entry;
  return (
    <Autocomplete.Item
      {...partAttributes(commandPalette, "entry", { disabled })}
      value={found}
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        // It has to be gone when the action opens a dialog or moves the focus. And the action has
        // to run at once, because browsers allow some things only as the answer to a press.
        flushSync(onClose);
        onPress?.();
      }}
    >
      <Content {...found} />
    </Autocomplete.Item>
  );
}

function LinkEntry({ found, onClose, href }: EntryProps & { readonly href: string }) {
  const address = useAddress(href, { onPress: found.entry.onPress });
  return (
    <Autocomplete.Item
      {...partAttributes(commandPalette, "entry", { disabled: false })}
      value={found}
      onClick={(event) => {
        // A press that opens another tab leaves the palette for the next one.
        if (staysHere(event)) flushSync(onClose);
        address.onClick(event);
      }}
      render={<a href={href} tabIndex={-1} draggable={false} />}
    >
      <Content {...found} />
    </Autocomplete.Item>
  );
}

function Content({ entry, spans }: Found<Entry>) {
  const { label, description, icon, shortcut } = entry;
  const arrange = useArrange(commandPalette);
  return arrange("entry", {
    mark: icon && (
      <span {...partAttributes(commandPalette, "mark")}>
        <Icon name={icon} />
      </span>
    ),
    label: (
      <span {...partAttributes(commandPalette, "label")}>
        {pieces(label, spans).map(({ text, typed }, index) =>
          typed ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: the pieces are their order
            <mark key={index} {...partAttributes(commandPalette, "match")}>
              {text}
            </mark>
          ) : (
            text
          ),
        )}
      </span>
    ),
    // The space keeps the two apart when they are read as one name.
    description: description && (
      <>
        {" "}
        <span {...partAttributes(commandPalette, "description")}>{description}</span>
      </>
    ),
    shortcut: shortcut && (
      <>
        {" "}
        <span {...partAttributes(commandPalette, "shortcut")}>
          <Shortcut keys={shortcut} />
        </span>
      </>
    ),
  });
}
