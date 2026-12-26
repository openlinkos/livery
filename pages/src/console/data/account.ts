import { ago, ahead, days, hours, minutes } from "./clock.ts";

export interface Session {
  readonly id: string;
  readonly device: string;
  readonly place: string;
  readonly address: string;
  readonly used: string;
  /** The one that the person is looking from. */
  readonly own: boolean;
}

export const sessions: readonly Session[] = [
  {
    id: "1",
    device: "Firefox 141, Linux",
    place: "Berlin",
    address: "198.51.100.23",
    used: ago(4),
    own: true,
  },
  {
    id: "2",
    device: "Tarnwick 3.8, phone",
    place: "Berlin",
    address: "203.0.113.77",
    used: ago(hours(3)),
    own: false,
  },
  {
    id: "3",
    device: "Chromium 147, Windows",
    place: "上海",
    address: "203.0.113.190",
    used: ago(days(9)),
    own: false,
  },
];

export interface AccessToken {
  readonly id: string;
  readonly name: string;
  readonly begins: string;
  readonly may: "read" | "write";
  readonly used: string | null;
  readonly expires: string | null;
}

export const tokens: readonly AccessToken[] = [
  {
    id: "1",
    name: "laptop command line",
    begins: "tw_7fK2",
    may: "write",
    used: ago(minutes(35)),
    expires: ahead(days(61)),
  },
  {
    id: "2",
    name: "weekly report",
    begins: "tw_Qm9d",
    may: "read",
    used: ago(days(3)),
    expires: ahead(days(6)),
  },
  { id: "3", name: "old phone", begins: "tw_a81X", may: "read", used: null, expires: null },
];

/** Not a secret of anything. */
export const factorSecret = "EXAM PLEO NLYN OTAR EALS ECRE";
export const factorAddress =
  "otpauth://totp/Tarnwick:ines@example.com?secret=EXAMPLEONLYNOTAREALSECRE&issuer=Tarnwick";
export const recoveryCodes = Array.from(
  { length: 8 },
  (_, index) => `exam-ple${index + 1}-only-${String(1000 + index * 137)}`,
).join("\n");
