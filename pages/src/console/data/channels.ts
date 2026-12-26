import { ago, days, hours, minutes } from "./clock.ts";

export type ChannelKind = "mail" | "chat" | "phone" | "webhook" | "calendar";

export interface Channel {
  readonly id: string;
  readonly name: string;
  readonly kind: ChannelKind;
  readonly target: string;
  readonly on: boolean;
  readonly sent: number;
  readonly last: string | null;
  readonly problem?: "expired";
  readonly rules: number;
}

export const channels: readonly Channel[] = [
  {
    id: "mail",
    name: "Platform mail",
    kind: "mail",
    target: "platform@example.com",
    on: true,
    sent: 412,
    last: ago(minutes(11)),
    rules: 9,
  },
  {
    id: "chat",
    name: "#on-call",
    kind: "chat",
    target: "Brindle chat",
    on: true,
    sent: 1208,
    last: ago(hours(10)),
    problem: "expired",
    rules: 14,
  },
  {
    id: "phone",
    name: "On-call phone",
    kind: "phone",
    target: "+49 30 5550 0142",
    on: true,
    sent: 23,
    last: ago(days(6)),
    rules: 3,
  },
  {
    id: "webhook",
    name: "Incident board",
    kind: "webhook",
    target: "https://incidents.example.com/hooks/tarnwick/9f2c41",
    on: true,
    sent: 388,
    last: ago(minutes(11)),
    rules: 6,
  },
  {
    id: "sha",
    name: "上海仓储值班群",
    kind: "chat",
    target: "Brindle chat",
    on: true,
    sent: 96,
    last: ago(minutes(11)),
    rules: 2,
  },
  {
    id: "calendar",
    name: "Maintenance calendar",
    kind: "calendar",
    target: "Operations",
    on: false,
    sent: 31,
    last: ago(days(38)),
    rules: 1,
  },
];

export const available: readonly ChannelKind[] = ["mail", "chat", "phone", "webhook", "calendar"];
