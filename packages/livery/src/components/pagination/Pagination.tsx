"use client";

import {
  type PaginationProps,
  pagination,
  partAttributes,
  rootAttributes,
} from "@openlinkos/livery-spec/runtime";
import { type ReactNode, type Ref, useLayoutEffect, useRef } from "react";
import {
  HiddenText,
  Trigger,
  useArrange,
  useControllable,
  useLivery,
  useMessages,
} from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";
import { pageNumbers } from "./page-numbers.ts";

export function Pagination(props: PaginationProps) {
  return props.shown === undefined ? <Pages {...props} /> : <More {...props} />;
}

type PagesProps = Extract<PaginationProps, { readonly pageSize: number }>;
type MoreProps = Extract<PaginationProps, { readonly shown: number }>;

function Pages({
  label,
  count,
  pageSize,
  page: given,
  defaultPage = 1,
  onPageChange,
  pageHref,
  ref,
}: PagesProps) {
  const message = useMessages(pagination);
  const arrange = useArrange(pagination);
  const { locale } = useLivery();
  const [kept, setPage] = useControllable(given, defaultPage, onPageChange);
  const pages = Math.max(1, Math.ceil(count / pageSize));
  // Filters can leave fewer pages than there were.
  const page = Math.min(Math.max(1, kept), pages);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, count);
  const [range, pressed] = useFocusOnRange({ previous: page === 1, next: page === pages });

  const step = (name: "previous" | "next", target: number) => {
    const off = target < 1 || target > pages;
    return (
      <IconButton
        icon={name === "previous" ? "chevron-start" : "chevron-end"}
        label={message(name)}
        emphasis="normal"
        disabled={off}
        href={off ? undefined : pageHref?.(target)}
        onPress={() => {
          pressed(name);
          if (!pageHref) setPage(target);
        }}
      />
    );
  };

  return (
    <nav {...rootAttributes(pagination, {})} ref={ref} aria-label={label}>
      {arrange("root", {
        range: (
          <Range ref={range}>
            {count === 0 ? message("nothing") : message("range", { from, to, count })}
          </Range>
        ),
        previous: pages > 1 && step("previous", page - 1),
        pages: pages > 1 && (
          <ol {...partAttributes(pagination, "pages")}>
            {pageNumbers(page, pages).map((number, index) =>
              number === null ? (
                <li
                  // The first gap and the second one: what stands in them changes with the page.
                  key={index < 3 ? "gap-start" : "gap-end"}
                  {...partAttributes(pagination, "gap")}
                  aria-hidden="true"
                >
                  …
                </li>
              ) : (
                <li
                  key={number}
                  {...partAttributes(pagination, "page", { current: number === page })}
                >
                  <Trigger aria-current={number === page ? "page" : undefined}>
                    <Button
                      emphasis="quiet"
                      href={pageHref?.(number)}
                      onPress={() => {
                        if (!pageHref && number !== page) setPage(number);
                      }}
                    >
                      <HiddenText>{message("page", { page: number })}</HiddenText>
                      <span aria-hidden="true">{new Intl.NumberFormat(locale).format(number)}</span>
                    </Button>
                  </Trigger>
                </li>
              ),
            )}
          </ol>
        ),
        next: pages > 1 && step("next", page + 1),
      })}
    </nav>
  );
}

function More({ label, shown, count, onLoadMore, busy = false, ref }: MoreProps) {
  const message = useMessages(pagination);
  const arrange = useArrange(pagination);
  const all = !onLoadMore || (count !== undefined && shown >= count);
  const [range, pressed] = useFocusOnRange({ more: all });
  const words = () => {
    if (shown === 0 && all) return message("nothing");
    if (all) return message("allShown", { shown });
    return count === undefined
      ? message("shown", { shown })
      : message("someShown", { shown, count });
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form
    <div
      {...rootAttributes(pagination, {})}
      ref={ref as Ref<HTMLDivElement> | undefined}
      role="group"
      aria-label={label}
    >
      {arrange("root", {
        range: <Range ref={range}>{words()}</Range>,
        more: !all && (
          <Button
            busy={busy}
            onPress={() => {
              pressed("more");
              onLoadMore?.();
            }}
          >
            {message("more")}
          </Button>
        ),
      })}
    </div>
  );
}

interface RangeProps {
  readonly ref: Ref<HTMLDivElement>;
  readonly children: ReactNode;
}

const Range = ({ ref, children }: RangeProps) => (
  <div {...partAttributes(pagination, "range")} ref={ref} role="status" tabIndex={-1}>
    {children}
  </div>
);

/**
 * A button that leads no further is disabled or gone, and cannot keep the focus. Then the words
 * beside it take it: they say why, and pressing Enter once more does nothing.
 */
function useFocusOnRange<Name extends string>(gone: Readonly<Record<Name, boolean>>) {
  const range = useRef<HTMLDivElement>(null);
  const last = useRef<Name>(undefined);
  useLayoutEffect(() => {
    if (last.current === undefined || !gone[last.current]) return;
    last.current = undefined;
    range.current?.focus({ preventScroll: true });
  });
  return [
    range,
    (name: Name) => {
      last.current = name;
    },
  ] as const;
}
