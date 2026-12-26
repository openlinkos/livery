"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import {
  type ConfirmDialogProps,
  confirmDialog,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import {
  Apart,
  firstField,
  isOfInputMethod,
  keepInside,
  showOutcome,
  Trigger,
  useArrange,
  useBothRefs,
  useControllable,
  useLivery,
  useMessages,
  useOverflowing,
} from "../../foundation/index.ts";
import { Hold } from "../../overlays/index.ts";
import { Button } from "../button/Button.tsx";
import { Field } from "../field/Field.tsx";
import { TextInput } from "../text-input/TextInput.tsx";

interface Attempt {
  readonly typed: string;
  readonly wrong: boolean;
  readonly work?: "busy" | "failed";
}

const fresh: Attempt = { typed: "", wrong: false };

export function ConfirmDialog(props: ConfirmDialogProps) {
  const {
    title,
    description,
    items = [],
    action,
    cancel,
    phrase,
    error,
    ...others
  } = withDefaults(confirmDialog, props);
  const { onConfirm, trigger, open, defaultOpen, onOpenChange, ref } = others;
  const { locale } = useLivery();
  const message = useMessages(confirmDialog);
  const arrange = useArrange(confirmDialog);
  const [shown, change] = useControllable(open, defaultOpen, onOpenChange);
  const [list, overflowing] = useOverflowing("block");
  const root = useRef<HTMLDivElement>(null);
  const bothRefs = useBothRefs(root, ref);
  const wayOut = useRef<HTMLElement>(null);
  const id = useId();

  // What was typed and what went wrong belong to one opening.
  const [{ typed, wrong, work }, setAttempt] = useState(fresh);
  const [before, setBefore] = useState(shown);
  if (before !== shown) {
    setBefore(shown);
    if (shown) setAttempt(fresh);
  }
  const running = useRef<object>(undefined);
  useEffect(() => {
    if (!shown) return;
    // Closed while the work is under way: what becomes of it is no longer told here.
    return () => {
      running.current = undefined;
    };
  }, [shown]);

  const confirm = async () => {
    if (work === "busy") return;
    if (phrase && plain(typed) !== plain(phrase)) {
      setAttempt({ typed, wrong: true });
      if (root.current) firstField(root.current)?.focus();
      return;
    }
    const own = {};
    running.current = own;
    try {
      const result: unknown = onConfirm?.();
      if (result instanceof Promise) {
        setAttempt({ typed, wrong: false, work: "busy" });
        await result;
      }
      if (running.current === own) change(false);
    } catch (reason) {
      console.error(reason);
      if (running.current !== own) return;
      setAttempt({ typed, wrong: false, work: "failed" });
      showOutcome(root.current, "failure");
    }
  };
  const confirmByEnter = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) return;
    if (!isOfInputMethod(event)) void confirm();
  };

  const failure = work === "busy" ? undefined : error || (work === "failed" && message("failed"));
  return (
    <AlertDialog.Root open={shown} onOpenChange={(next) => change(next)}>
      {trigger && (
        <AlertDialog.Trigger
          render={(attributes) => <Trigger {...attributes}>{trigger}</Trigger>}
        />
      )}
      <AlertDialog.Portal>
        <AlertDialog.Backdrop
          {...partAttributes(confirmDialog, "scrim")}
          {...keepInside}
          forceRender
        />
        <AlertDialog.Popup
          {...rootAttributes(confirmDialog, {})}
          {...keepInside}
          ref={bothRefs}
          aria-describedby={items.length > 0 ? `${id}-text ${id}-items` : `${id}-text`}
          initialFocus={(by) =>
            (by !== "touch" && root.current && firstField(root.current)) || wayOut.current
          }
          onKeyDown={confirmByEnter}
        >
          <Hold still={!shown}>
            <Apart>
              {arrange("root", {
                title: (
                  <AlertDialog.Title {...partAttributes(confirmDialog, "title")}>
                    {title}
                  </AlertDialog.Title>
                ),
                description: (
                  <AlertDialog.Description
                    {...partAttributes(confirmDialog, "description")}
                    id={`${id}-text`}
                    render={<div />}
                  >
                    {description}
                  </AlertDialog.Description>
                ),
                items: items.length > 0 && (
                  <ul
                    {...partAttributes(confirmDialog, "list", { overflowing })}
                    id={`${id}-items`}
                    ref={list}
                    tabIndex={overflowing ? 0 : undefined}
                  >
                    {items.map((item) => (
                      <li key={item.id} {...partAttributes(confirmDialog, "entry")}>
                        {arrange("entry", {
                          label: <span>{item.label}</span>,
                          count: item.count !== undefined && (
                            <>
                              {" "}
                              <span {...partAttributes(confirmDialog, "count")}>
                                {new Intl.NumberFormat(locale).format(item.count)}
                              </span>
                            </>
                          ),
                        })}
                      </li>
                    ))}
                  </ul>
                ),
                phrase: phrase && (
                  <Field
                    label={message("typePhrase", { phrase })}
                    error={wrong ? message("wrongPhrase", { phrase }) : undefined}
                  >
                    <TextInput
                      value={typed}
                      onValueChange={(next) => setAttempt({ typed: next, wrong: false })}
                      readOnly={work === "busy"}
                      autoComplete="off"
                    />
                  </Field>
                ),
                error: failure && (
                  <div {...partAttributes(confirmDialog, "error")} role="alert">
                    {failure}
                  </div>
                ),
                actions: (
                  <div {...partAttributes(confirmDialog, "actions")}>
                    {arrange("actions", {
                      action: (
                        <Button
                          intent="danger"
                          busy={work === "busy"}
                          onPress={() => void confirm()}
                        >
                          {action}
                        </Button>
                      ),
                      cancel: (
                        <Button ref={wayOut} onPress={() => change(false)}>
                          {work === "busy" ? message("close") : (cancel ?? message("cancel"))}
                        </Button>
                      ),
                    })}
                  </div>
                ),
              })}
            </Apart>
          </Hold>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

/** The same words can be stored in two ways: “é” as one character, or as “e” with an accent. */
function plain(text: string): string {
  return text.normalize("NFC").trim();
}
