import { neutral, styles } from "../styles.ts";

const packageOf = (name: string) => `@openlinkos/livery-style-${name}`;

/** The style that a new project takes, and the one that it changes to. */
export const [first = "<name>", second = "<another>"] = styles
  .map(({ name }) => name)
  .filter((name) => name !== neutral);

/** The one file of a project that names its style, as `livery init` writes it. */
export const appearance = (name: string): string => `import "@openlinkos/livery/base.css";
import "${packageOf(name)}/style.css";
import { LiveryProvider } from "@openlinkos/livery";
import { style } from "${packageOf(name)}";
import type { ReactNode } from "react";

export function Appearance({ children }: { children: ReactNode }) {
  return (
    <LiveryProvider style={style} mode="system">
      {children}
    </LiveryProvider>
  );
}
`;

/** What `livery init` does with the packages, for a project where it does not run. */
export const install = (name: string): string => `npm install @openlinkos/livery ${packageOf(name)}
npm install --save-dev @openlinkos/livery-cli`;
