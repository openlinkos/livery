import type { TokenRoleName } from "@openlinkos/livery-spec/runtime";
import type { ITheme } from "@xterm/xterm";

const names = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"] as const;

/** The first sixteen colours of a terminal, in the order of their numbers. */
export const ansiRoles = [
  ...names.map((name) => `color.terminal.${name}` as const),
  ...names.map((name) => `color.terminal.bright-${name}` as const),
] as const satisfies readonly TokenRoleName[];

export const terminalRoles = [
  ...ansiRoles,
  "color.terminal.background",
  "color.terminal.foreground",
  "color.terminal.cursor",
  "color.terminal.selection",
  // Neither is a colour. The size of the text can change with the density.
  "text.code",
  "size.control",
] as const satisfies readonly TokenRoleName[];

type Values = Readonly<Record<(typeof terminalRoles)[number], string>>;

export function themeOf(values: Values): ITheme {
  const ansi = names.flatMap((name) => [
    [name, values[`color.terminal.${name}`]],
    [
      `bright${name.charAt(0).toUpperCase()}${name.slice(1)}`,
      values[`color.terminal.bright-${name}`],
    ],
  ]);
  return {
    ...Object.fromEntries(ansi),
    background: values["color.terminal.background"],
    foreground: values["color.terminal.foreground"],
    cursor: values["color.terminal.cursor"],
    cursorAccent: values["color.terminal.background"],
    selectionBackground: values["color.terminal.selection"],
  };
}

/** The levels of red, green and blue from which the colours 16 to 231 are mixed. */
const levels = [0, 95, 135, 175, 215, 255] as const;

/** One of the 256 colours, as CSS writes it. The first sixteen belong to the style. */
export function ansiColor(index: number): string {
  const role = ansiRoles[index];
  if (role) return `var(--lv-${role.replaceAll(".", "-")})`;
  const place = index - 16;
  const level = (step: number) => levels[Math.floor(place / step) % 6] ?? 0;
  const grey = 8 + 10 * (index - 232);
  return index < 232 ? `rgb(${level(36)} ${level(6)} ${level(1)})` : `rgb(${grey} ${grey} ${grey})`;
}
