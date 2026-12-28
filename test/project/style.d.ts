/** What both styles have in common here. Each check of types reads the files of the styles by themselves. */
declare module "style:navigation" {
  export function connect(router: {
    href: (to: string) => string;
    go: (to: string) => unknown;
    current: () => string;
    order: string[][];
    movesItself?: boolean;
  }): void;
  export function navigate(to: string): void;
}
declare module "style:link" {
  import type { ReactNode } from "react";
  export function Link(props: { to: string; target?: "_blank"; children: ReactNode }): ReactNode;
}
