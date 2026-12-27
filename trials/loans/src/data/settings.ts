import type { Settings } from "../logic/types";

/** The day that counts as today, so that the application is the same tomorrow. A Wednesday. */
export const today = "2026-10-14";

export const settings: Settings = {
  notice: 28,
  longest: 12,
  answer: 14,
  dampFrom: 45,
  dampTo: 55,
  warmFrom: 18,
  warmTo: 21,
  remind: true,
  remindBefore: 14,
  weekly: false,
};
