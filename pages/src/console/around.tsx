import { Toasts } from "@openlinkos/livery";
import type { ReactNode } from "react";
import { LocaleContext } from "./copy.ts";

interface AroundProps {
  readonly children: ReactNode;
  readonly locale: string;
}

/** What stands around every screen. */
export const Around = ({ children, locale }: AroundProps) => (
  <LocaleContext value={locale}>
    {children}
    <Toasts />
  </LocaleContext>
);
