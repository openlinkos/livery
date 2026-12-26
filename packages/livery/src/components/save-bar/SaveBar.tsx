"use client";

import {
  partAttributes,
  rootAttributes,
  type SaveBarProps,
  saveBar,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { type RefObject, useEffect, useId, useLayoutEffect, useRef } from "react";
import {
  HiddenText,
  showOutcome,
  useArrange,
  useBothRefs,
  useFocusBack,
  useMessages,
  useOrder,
} from "../../foundation/index.ts";
import { useLastOutside, useNothingBehind } from "../../overlays/index.ts";
import { Button } from "../button/Button.tsx";
import { Icon } from "../icon/Icon.tsx";

/** As many as fit beside the buttons. The others are on the page anyway. */
const most = 3;

export function SaveBar(props: SaveBarProps) {
  const { items = [], busy } = props;
  const message = useMessages(saveBar);
  const root = useRef<HTMLElement>(null);
  // From the start, because the field that is changed first has the focus before the bar is there.
  const last = useLastOutside(root, true);
  const shown = items.length > 0;
  return (
    <>
      {/* It has to be there before it has something to say, or it is not read. */}
      <span role="status">
        <HiddenText>{shown && message(busy ? "saving" : "there")}</HiddenText>
      </span>
      {shown && <Bar {...props} root={root} last={last} />}
    </>
  );
}

/** An error after the work is a failure. When the bar goes instead, everything was saved. */
function useOutcome(
  root: RefObject<HTMLElement | null>,
  busy: boolean,
  error: string | undefined,
): void {
  const wasBusy = useRef(false);
  useEffect(() => {
    if (wasBusy.current && !busy && error) showOutcome(root.current, "failure");
    wasBusy.current = busy;
  }, [root, busy, error]);
  useLayoutEffect(() => {
    const bar = root.current;
    return () => {
      if (wasBusy.current) bar?.setAttribute("data-outcome", "success");
    };
  }, [root]);
}

interface BarProps extends SaveBarProps {
  readonly root: RefObject<HTMLElement | null>;
  readonly last: RefObject<HTMLElement | undefined>;
}

function Bar({ root, last, ref, ...props }: BarProps) {
  const { items, action, onSave, onDiscard, busy, error } = withDefaults(saveBar, props);
  const message = useMessages(saveBar);
  const arrange = useArrange(saveBar);
  const titleId = useId();
  const [list, order] = useOrder<HTMLUListElement>(items);
  useOutcome(root, busy, error);
  useFocusBack(root, last);
  useNothingBehind(root);
  const value = (text: string) => text || message("none");
  return (
    <section
      {...rootAttributes(saveBar, { busy })}
      ref={useBothRefs(root, ref)}
      aria-labelledby={titleId}
    >
      {arrange("root", {
        title: (
          <div {...partAttributes(saveBar, "title")} id={titleId}>
            {busy ? message("saving") : message("changed", { count: items.length })}
          </div>
        ),
        changes: (
          <ul {...partAttributes(saveBar, "list")} ref={list}>
            {items.slice(0, most).map(({ id, label, before, after }) => (
              <li key={id} {...partAttributes(saveBar, "entry")}>
                <span {...partAttributes(saveBar, "label")}>{label}</span>
                {before !== undefined && (
                  <span {...partAttributes(saveBar, "before")}>{value(before)}</span>
                )}
                {before !== undefined && after !== undefined && (
                  <span {...partAttributes(saveBar, "arrow")}>
                    <Icon name="forward" label={message("becomes")} />
                  </span>
                )}
                {after !== undefined && (
                  <span {...partAttributes(saveBar, "after")}>{value(after)}</span>
                )}
              </li>
            ))}
            {items.length > most && (
              <li {...partAttributes(saveBar, "rest")}>
                {message("rest", { count: items.length - most })}
              </li>
            )}
            {order}
          </ul>
        ),
        error: error && (
          <div {...partAttributes(saveBar, "error")} role="alert">
            {error}
          </div>
        ),
        actions: (
          <div {...partAttributes(saveBar, "actions")}>
            <Button
              intent="primary"
              busy={busy}
              submit={!onSave}
              onPress={onSave && (() => onSave())}
            >
              {action ?? message("save")}
            </Button>
            <Button emphasis="quiet" disabled={busy} onPress={() => onDiscard?.()}>
              {message("discard")}
            </Button>
          </div>
        ),
      })}
    </section>
  );
}
