import { type TokenRole, tokenRoles } from "@openlinkos/livery-spec";
import { neverInChinese, roleInChinese } from "../docs/tokens.zh.ts";
import { useLooks } from "../looks.ts";

const all = tokenRoles as Readonly<Record<string, TokenRole>>;

/** The roles whose names begin with one of these, in the order of the specification. */
export const rolesOf = (...starts: readonly string[]): readonly string[] =>
  Object.keys(all).filter((role) => starts.some((start) => role.startsWith(start)));

/** `color.text.default` as it stands in a style sheet. */
export const variableOf = (role: string): string => `--lv-${role.replaceAll(".", "-")}`;

export const roleOf = (role: string): TokenRole | undefined => all[role];

/** What a role is for, in the language of the page. */
export function useRoleUse(): (role: string) => string {
  const { language } = useLooks().place.view;
  return (role) => (language === "zh-CN" ? roleInChinese(role) : undefined) ?? all[role]?.use ?? "";
}

/** What it must not be used for. */
export function useRoleNever(): (role: string) => string {
  const { language } = useLooks().place.view;
  return (role) => {
    const never = all[role]?.never ?? "";
    const said = (language === "zh-CN" ? neverInChinese(never) : undefined) ?? never;
    return said.replaceAll("`", "");
  };
}
