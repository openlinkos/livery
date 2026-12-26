"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Toast as BaseToast } from "@base-ui/react/toast";
import {
  partAttributes,
  rootAttributes,
  type ToastMessage,
  type ToastsProps,
  toasts,
} from "@openlinkos/livery-spec/runtime";
import { type RefObject, useEffect, useRef } from "react";
import {
  KeepsOrder,
  report,
  useArrange,
  useBothRefs,
  useMessages,
} from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";
import { Icon } from "../icon/Icon.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";

type Shown = BaseToast.Root.ToastObject<Pick<ToastMessage, "action">>;
type Status = NonNullable<ToastMessage["status"]>;

/** As many as a person can take in, and as a phone has room for. */
const most = 3;

const manager = BaseToast.createToastManager<Pick<ToastMessage, "action">>();

/** Messages from before there is a place for them, such as while a page loads. */
const waiting: ToastMessage[] = [];
let places = 0;

function show({ title, description, status = "success", action }: ToastMessage): void {
  const stays = status === "warning" || status === "danger";
  manager.add({
    // The same words again are the same message. One with an action takes back one thing only.
    ...(!action && { id: `livery-toast-${JSON.stringify([status, title, description])}` }),
    title,
    description,
    type: status,
    timeout: stays ? 0 : action ? 10_000 : 5_000,
    data: { action },
  });
}

/** Shows a message. `Toasts` has to be rendered once, at the root of the project. */
export function toast(message: ToastMessage): void {
  if (places > 0) {
    show(message);
    return;
  }
  waiting.push(message);
  if (waiting.length > most) waiting.shift();
  setTimeout(() => {
    if (waiting.includes(message)) {
      report(
        `“${message.title}” is not shown. Render <Toasts /> once, at the root of the project.`,
      );
    }
  }, 1_000);
}

export function Toasts({ ref }: ToastsProps) {
  const message = useMessages(toasts);
  const viewport = useRef<HTMLDivElement>(null);
  const bothRefs = useBothRefs(viewport, ref);
  useEffect(() => {
    places++;
    for (const early of waiting.splice(0)) show(early);
    return () => {
      places--;
    };
  }, []);
  return (
    <BaseToast.Provider toastManager={manager} limit={most}>
      <BaseToast.Portal>
        <BaseToast.Viewport
          {...rootAttributes(toasts, {})}
          ref={bothRefs}
          aria-label={message("region")}
        >
          <Messages viewport={viewport} />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

function Messages({ viewport }: { readonly viewport: RefObject<HTMLDivElement | null> }) {
  const { toasts: shown, close } = BaseToast.useToastManager<Pick<ToastMessage, "action">>();
  const there = shown.filter(({ transitionStatus }) => transitionStatus !== "ending");
  // The oldest of those that would go by themselves. What has to be closed is not lost: the oldest
  // waits until there is room again. All go at once: one after the other, each would be another
  // round of drawing, and React gives up after some.
  const passing = there.slice(1).filter(({ timeout }) => timeout !== 0);
  const surplus = there.length > most ? passing.slice(most - there.length) : [];
  const ids = surplus.map(({ id }) => id).join("\n");
  useEffect(() => {
    if (ids) for (const id of ids.split("\n")) close(id);
  }, [ids, close]);
  return (
    <>
      {shown.map(
        (entry) =>
          !entry.limited && (
            <Message key={entry.id} entry={entry} onClose={() => close(entry.id)} />
          ),
      )}
      <KeepsOrder list={viewport} of={shown} />
    </>
  );
}

function Message({ entry, onClose }: { readonly entry: Shown; readonly onClose: () => void }) {
  const message = useMessages(toasts);
  const arrange = useArrange(toasts);
  const status = entry.type as Status;
  const action = entry.data?.action;
  return (
    <BaseToast.Root
      {...partAttributes(toasts, "toast", { status })}
      toast={entry}
      swipeDirection={useDirection() === "rtl" ? ["left", "down"] : ["right", "down"]}
    >
      {arrange("toast", {
        mark: (
          <span {...partAttributes(toasts, "mark")}>
            <Icon name={status} label={message(status)} />
          </span>
        ),
        title: (
          <BaseToast.Title {...partAttributes(toasts, "title")} render={<div />}>
            {entry.title}
          </BaseToast.Title>
        ),
        description: entry.description && (
          <BaseToast.Description {...partAttributes(toasts, "description")} render={<div />}>
            {entry.description}
          </BaseToast.Description>
        ),
        actions: action && (
          <div {...partAttributes(toasts, "actions")}>
            <Button
              onPress={() => {
                action.onPress();
                onClose();
              }}
            >
              {action.label}
            </Button>
          </div>
        ),
        close: (
          <div {...partAttributes(toasts, "close")}>
            <IconButton icon="close" label={message("close")} onPress={onClose} />
          </div>
        ),
      })}
    </BaseToast.Root>
  );
}
