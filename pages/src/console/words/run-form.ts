import { copy, number } from "../copy.ts";

export const runFormWords = copy(
  {
    runs: "Runs",
    title: "Start a run",
    facts: "A new version goes to the machines you choose, a few at a time.",
    what: "What",
    version: "Version",
    where: "Where",
    whereText: (chosen: number, total: number) =>
      `${number(chosen)} of ${number(total)} machines chosen. Only those for tests, because this version is not released.`,
    machines: "Machines",
    terminal: "Terminal open",
    noneTitle: "Choose at least one machine",
    noneText: "A box on a region or a group takes all in it that report.",
    how: "How",
    atOnce: "Machines at a time",
    atOnceHelp: "The next ones follow when these answer.",
    unit: "machines",
    stop: "Stop when one fails",
    stopText: "Those that were not reached keep the version they have.",
    start: (chosen: number) =>
      chosen === 0
        ? "Start"
        : `Start on ${number(chosen)} ${chosen === 1 ? "machine" : "machines"}`,
    cancel: "Cancel",
  },
  {
    runs: "发布",
    title: "新建发布",
    facts: "新版本将分批发布到你选择的机器。",
    what: "内容",
    version: "版本",
    where: "范围",
    whereText: (chosen, total) =>
      `已选择 ${number(chosen)} / ${number(total)} 台机器。此版本尚未正式发布，仅可用于测试机器。`,
    machines: "机器",
    terminal: "终端使用中",
    noneTitle: "请至少选择一台机器",
    noneText: "勾选地区或分组，即选择其中所有正常上报的机器。",
    how: "方式",
    atOnce: "每批机器数",
    atOnceHelp: "这一批响应正常后再继续下一批。",
    unit: "台",
    stop: "一台失败即停止",
    stopText: "未涉及的机器保持原有版本。",
    start: (chosen) => (chosen === 0 ? "开始发布" : `发布到 ${number(chosen)} 台机器`),
    cancel: "取消",
  },
);
