"use client";

import {
  type ListDetailProps,
  listDetail,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  HiddenText,
  useArrange,
  useBothRefs,
  useMessages,
  useOverflowing,
} from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";

export function ListDetail(props: ListDetailProps) {
  const { label, children, detail, empty, listWidth, onClose, ref } = withDefaults(
    listDetail,
    props,
  );
  const message = useMessages(listDetail);
  const arrange = useArrange(listDetail);
  const list = useRef<HTMLDivElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const [watch, overflowing] = useOverflowing("block");
  const placeRef = useBothRefs(place, watch);
  /** Where a person was in the list. */
  const last = useRef<HTMLElement>(null);
  const isOpen = Boolean(detail);

  // What a person has just picked begins at its top. In a narrow window it has taken the place of
  // the list, and of what had the focus.
  const [announced, setAnnounced] = useState<string>();
  const before = useRef(isOpen ? label : undefined);
  useEffect(() => {
    const now = isOpen ? label : undefined;
    if (before.current === now) return;
    const wasOpen = before.current !== undefined;
    before.current = now;
    if (now === undefined) {
      setAnnounced(undefined);
      if (wasOpen && nobodyHasFocus()) last.current?.focus();
      return;
    }
    place.current?.scrollTo({ top: 0 });
    if (list.current?.checkVisibility()) setAnnounced(now);
    else place.current?.focus();
  }, [isOpen, label]);

  // While the focus goes with what is taken away, the browser says so to nobody.
  useLayoutEffect(() => {
    const box = list.current;
    const note = ({ target }: FocusEvent) => {
      last.current = target as HTMLElement;
    };
    box?.addEventListener("focusin", note);
    return () => box?.removeEventListener("focusin", note);
  }, []);

  return (
    <div {...rootAttributes(listDetail, { listWidth, open: isOpen })} ref={ref}>
      <HiddenText>
        <span role="status">{announced}</span>
      </HiddenText>
      {arrange("root", {
        list: (
          <div {...partAttributes(listDetail, "list")} ref={list}>
            {children}
          </div>
        ),
        detail: isOpen && (
          // biome-ignore lint/a11y/useSemanticElements: the attributes are the same for every part
          <div
            {...partAttributes(listDetail, "detail")}
            ref={placeRef}
            role="region"
            aria-label={label}
            tabIndex={overflowing ? 0 : -1}
          >
            {arrange("detail", {
              back: (
                <div {...partAttributes(listDetail, "back")}>
                  <Button icon="back" emphasis="quiet" onPress={() => onClose()}>
                    {message("back")}
                  </Button>
                </div>
              ),
              content: detail,
            })}
          </div>
        ),
        nothing: !isOpen && empty && <div {...partAttributes(listDetail, "nothing")}>{empty}</div>,
      })}
    </div>
  );
}

const nobodyHasFocus = () =>
  document.activeElement === null || document.activeElement === document.body;
