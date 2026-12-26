import { channels } from "../data/channels.ts";
import { monitors } from "../data/monitors.ts";
import { people } from "../data/people.ts";
import {
  type MonitorDraft,
  MonitorFormPage,
  type MonitorFormPageProps,
} from "../pages/monitor-form.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing, Sent } from "./shared.tsx";

const empty: MonitorDraft = {
  kind: "http",
  name: "",
  address: "",
  contains: "",
  headers: "",
  interval: 60,
  timeout: 10,
  places: ["Frankfurt", "Singapore", "Virginia"],
  channels: ["chat"],
  owner: null,
  note: "",
};

const filled: MonitorDraft = {
  kind: "http",
  name: "快递面单打印服务（上海仓储二期）健康检查",
  address:
    "https://label-printer.shanghai-warehouse-phase-two.internal.example.com/api/v2/printers/health?include=queue,paper,ribbon",
  contains: '"queue":"moving"',
  headers: "Accept: application/json\nX-Depot: sha-02\nX-Reason: monitor",
  interval: 30,
  timeout: 5,
  places: ["Frankfurt", "Singapore", "上海"],
  channels: ["chat", "phone", "sha", "webhook"],
  owner: "maximiliane",
  note: "打印机卡纸时服务也会报告 503。先看仓库的摄像头，再重启服务。\nIf the queue is longer than 400, call the depot first: they switch to the second printer by hand.",
};

const wrong: MonitorDraft = {
  ...empty,
  address: "label-printer.example.com/healthz",
  interval: 30,
  timeout: 45,
  places: ["Frankfurt"],
};

const monitorForm = (draft: MonitorDraft, props: Partial<MonitorFormPageProps> = {}) =>
  framed(
    "monitors",
    <MonitorFormPage
      draft={draft}
      regions={["Frankfurt", "Singapore", "Virginia", "São Paulo", "上海"]}
      channels={channels}
      people={people}
      names={monitors.map(({ name }) => name)}
      onCreate={nothing}
      onTest={nothing}
      {...props}
    />,
  );

export const screens = {
  "monitor-form": () => monitorForm(empty),
  "monitor-form.mistakes": () => <Sent>{monitorForm(wrong)}</Sent>,
  "monitor-form.filled": () => monitorForm(filled, { tested: true }),
  "monitor-form.sending": () => monitorForm(filled, { busy: true }),
  "monitor-form.not-saved": () => monitorForm(filled, { failed: true }),
} satisfies Screens;
