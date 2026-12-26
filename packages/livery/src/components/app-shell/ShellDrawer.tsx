"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Drawer } from "@base-ui/react/drawer";
import { appShell, partAttributes } from "@openlinkos/livery-spec/runtime";
import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { Apart, useArrange, useMessages } from "../../foundation/index.ts";
import { IconButton } from "../icon-button/IconButton.tsx";

interface ShellDrawerProps {
  /** What stands before the pages. */
  readonly areas: ReactNode;
  readonly children: ReactNode;
  readonly id: string;
  readonly open: boolean;
  readonly onOpen: (open: boolean) => void;
  /** Whether a click shows another page. */
  readonly leaves: (event: MouseEvent) => boolean;
  /** What has the focus when it has closed. */
  readonly focusAfter: (left: boolean) => HTMLElement | null;
  /** Called with the element that has the navigation in it. */
  readonly shown: (element: HTMLElement | null) => void;
}

/** The navigation of a narrow window, which slides in over the page. */
export function ShellDrawer(props: ShellDrawerProps) {
  const { areas, children, id, open, onOpen, leaves, focusAfter, shown } = props;
  const arrange = useArrange(appShell);
  const message = useMessages(appShell);
  const direction = useDirection();
  const isLeaving = useRef(false);
  // Pressed before it had loaded, it still slides in and is not suddenly there.
  const [isReady, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (open) isLeaving.current = false;
  }, [open]);

  return (
    <Drawer.Root
      open={open && isReady}
      onOpenChange={onOpen}
      swipeDirection={direction === "rtl" ? "right" : "left"}
    >
      <Drawer.Portal>
        <Drawer.Backdrop {...partAttributes(appShell, "scrim")} />
        <Drawer.Viewport>
          <Drawer.Popup
            {...partAttributes(appShell, "drawer")}
            id={id}
            aria-label={message("navigation")}
            ref={shown}
            finalFocus={() => focusAfter(isLeaving.current)}
            onClick={(event) => {
              if (!leaves(event)) return;
              isLeaving.current = true;
              onOpen(false);
            }}
          >
            <Apart>
              {arrange("drawer", {
                close: (
                  <div {...partAttributes(appShell, "close")}>
                    <IconButton
                      icon="close"
                      label={message("close")}
                      emphasis="quiet"
                      onPress={() => onOpen(false)}
                    />
                  </div>
                ),
                areas,
                sidebar:
                  areas && children ? (
                    <div {...partAttributes(appShell, "pages")}>{children}</div>
                  ) : (
                    children
                  ),
              })}
            </Apart>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
