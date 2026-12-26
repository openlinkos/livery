import { copy, number } from "../copy.ts";
import type { RunState } from "../data/runs.ts";

export const runsWords = copy(
  {
    title: "Runs",
    facts: "Every new version that went out to machines in the last 90 days",
    start: "Start a run",
    search: "Search versions and people",
    filter: "Filter runs",
    name: "Version",
    state: "State",
    states: {
      running: "Running",
      done: "Done",
      failed: "Failed",
      stopped: "Stopped",
    } as Record<RunState, string>,
    machines: "Machines",
    share: (done: number, total: number) =>
      done === total ? number(total) : `${number(done)} of ${number(total)}`,
    by: "Started by",
    started: "Started",
    took: "Took",
    failedTitle: "Stopped after 1 of 48 machines failed",
    failedText:
      "It answers with 503, because the table parcel_labels is missing in its database. The machines that were not reached keep the version they had.",
    output: (name: string) => `The last output of ${name}`,
    page: "Go to the run",
    noMatch: "No run matches these filters",
  },
  {
    title: "发布",
    facts: "最近 90 天发布到机器的全部新版本",
    start: "新建发布",
    search: "搜索版本和人员",
    filter: "筛选发布",
    name: "版本",
    state: "状态",
    states: { running: "进行中", done: "已完成", failed: "失败", stopped: "已停止" },
    machines: "机器",
    share: (done, total) => (done === total ? number(total) : `${number(done)} / ${number(total)}`),
    by: "发起者",
    started: "开始时间",
    took: "用时",
    failedTitle: "48 台机器中有 1 台失败，已停止",
    failedText: "数据库中缺少表 parcel_labels，返回 503。未涉及的机器保持原有版本。",
    output: (name) => `${name}的最近输出`,
    page: "查看此发布",
    noMatch: "没有符合筛选条件的发布",
  },
);
