"use client";

import {
  type PageProps,
  page,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import type { Ref } from "react";
import { OwnTitle, useArrange, useOrder } from "../../foundation/index.ts";

export function Page(props: PageProps) {
  const { children, header, brand, width, ref } = withDefaults(page, props);
  const arrange = useArrange(page);
  const [list, order] = useOrder<HTMLDivElement>(children, ref as Ref<HTMLDivElement>);
  const Root = brand ? "main" : "div";
  return (
    <Root {...rootAttributes(page, { width })} ref={list}>
      {arrange("root", {
        brand: brand && <div {...partAttributes(page, "brand")}>{brand}</div>,
        header: header && <div {...partAttributes(page, "header")}>{header}</div>,
        content: header ? children : <OwnTitle>{children}</OwnTitle>,
      })}
      {order}
    </Root>
  );
}
