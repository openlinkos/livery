"use client";

import {
  type AppShellProps,
  appShell,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import {
  type MouseEvent,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  InAreas,
  staysHere,
  Trigger,
  useArrange,
  useControllable,
  useLater,
  useMessages,
  useNarrowerThan,
} from "../../foundation/index.ts";
import { IconButton } from "../icon-button/IconButton.tsx";
import { Link } from "../link/Link.tsx";

/** The drawer of a narrow window. A wide window never fetches it. */
const loadDrawer = () => import("./ShellDrawer.tsx").then((module) => module.ShellDrawer);

export function AppShell(props: AppShellProps) {
  const {
    children,
    brand,
    areas,
    sidebar,
    actions,
    defaultCollapsed,
    onCollapsedChange,
    ref,
    ...given
  } = withDefaults(appShell, props);
  const arrange = useArrange(appShell);
  const message = useMessages(appShell);
  const narrow = useNarrowerThan("medium");
  const [collapsed, setCollapsed] = useControllable(
    given.collapsed,
    defaultCollapsed,
    onCollapsedChange,
  );
  const [open, setOpen] = useState(false);
  const hasButton = Boolean(sidebar || (narrow && areas));
  const ShellDrawer = useLater(loadDrawer, {
    isWanted: narrow && hasButton,
    isUrgent: open,
    // Whoever presses the button again tries again.
    onFailure: useCallback(() => setOpen(false), []),
  });
  // Otherwise it would come back when the window becomes narrow again.
  if (open && !narrow) setOpen(false);

  const main = useRef<HTMLElement>(null);
  const button = useRef<HTMLElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const id = useId();
  useImperativeHandle(ref, () => main.current as HTMLElement);
  // Another area has other pages, and the sidebar would stay as far down as it was.
  const shown = useRef<Element>(null);
  useEffect(() => {
    const current = side.current?.querySelector(currentPage) ?? null;
    if (current !== shown.current) showCurrent(side.current);
    shown.current = current;
  });

  const isShown = narrow ? open : !collapsed;
  const place = `${id}${narrow ? "drawer" : "sidebar"}`;
  const toggle = () => {
    if (!narrow) return setCollapsed(!collapsed);
    setOpen(true);
  };

  const menu = hasButton && (
    <div {...partAttributes(appShell, "menu")}>
      <Trigger
        ref={button}
        aria-expanded={isShown}
        aria-controls={isShown ? place : undefined}
        aria-haspopup={narrow ? "dialog" : undefined}
      >
        <IconButton icon="menu" label={message("navigation")} emphasis="quiet" onPress={toggle} />
      </Trigger>
    </div>
  );
  const name = <div {...partAttributes(appShell, "brand")}>{brand}</div>;
  const hasRow = Boolean(areas) && !narrow;
  const bar = arrange("bar", {
    // Beside the areas it comes and goes with them, and the name of the product must not move.
    ...(hasRow ? { brand: name, menu } : { menu, brand: name }),
    areas: hasRow && (
      <div {...partAttributes(appShell, "areas")}>
        <InAreas value="bar">{areas}</InAreas>
      </div>
    ),
    actions: actions && <div {...partAttributes(appShell, "actions")}>{actions}</div>,
  });

  return (
    <div {...rootAttributes(appShell, { collapsed })}>
      {arrange("root", {
        skip: (
          <div {...partAttributes(appShell, "skip")}>
            <Trigger
              onClick={(event) => {
                // The address stays as it is. For a router that uses the hash it would be a page.
                event.preventDefault();
                main.current?.focus();
              }}
            >
              <Link href={`#${id}main`}>{message("skip")}</Link>
            </Trigger>
          </div>
        ),
        bar: <header {...partAttributes(appShell, "bar")}>{bar}</header>,
        sidebar: sidebar && !narrow && !collapsed && (
          <div {...partAttributes(appShell, "sidebar")} id={place} ref={side}>
            {sidebar}
          </div>
        ),
        main: (
          <main {...partAttributes(appShell, "main")} id={`${id}main`} tabIndex={-1} ref={main}>
            {children}
          </main>
        ),
      })}
      {hasButton && ShellDrawer && (
        <ShellDrawer
          id={place}
          open={narrow && open}
          onOpen={setOpen}
          leaves={leadsAway}
          focusAfter={(left) => (left ? main.current : button.current)}
          shown={showCurrent}
          areas={areas && <InAreas value="drawer">{areas}</InAreas>}
        >
          {sidebar}
        </ShellDrawer>
      )}
    </div>
  );
}

/** Whether a click on a link shows another page in this window. */
function leadsAway(event: MouseEvent): boolean {
  const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
  return link !== null && link.target !== "_blank" && staysHere(event);
}

const currentPage = '[aria-current="page"]';

/** Scrolls a navigation that is longer than the window to the entry of the current page. */
function showCurrent(element: HTMLElement | null): void {
  const current = element?.querySelector(currentPage);
  if (!element || !current) return;
  const { top, bottom } = element.getBoundingClientRect();
  const place = current.getBoundingClientRect();
  if (place.top >= top && place.bottom <= Math.min(bottom, window.innerHeight)) return;
  element.scrollTop += (place.top + place.bottom) / 2 - (top + bottom) / 2;
}
