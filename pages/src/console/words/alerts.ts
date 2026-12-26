import { copy, number } from "../copy.ts";
import type { Alert, AlertEvent } from "../data/alerts.ts";

const unitOf = { disk: "%", memory: "%", slow: " ms" } as const;

export const alertsWords = copy(
  {
    title: "Alerts",
    facts: (open: number, taken: number) => `${number(open)} open, ${number(taken)} taken on`,
    rules: "Rules",
    filter: "Filter alerts",
    search: "Search alerts",
    state: "State",
    team: "Team",
    alert: "Alert",
    since: "Since",
    none: "No alert is open",
    noneText: "The last one was settled 40 minutes ago. New ones appear here by themselves.",
    noMatch: "No alert matches these filters",
    pick: "Pick an alert",
    pickText: "What was measured and what to do about it appears here.",
    about: ({ subject }: Alert) => `Alert of ${subject}`,
    says: ({ reason, value, limit }: Alert): string => {
      if (reason === "certificate") {
        return `The certificate expires in ${value} days. A warning is due ${limit} days before.`;
      }
      if (reason === "down" || reason === "offline") {
        return `No answer for ${Math.round(value / 60)} min. The limit is ${Math.round(limit / 60)} min.`;
      }
      return `${number(value)}${unitOf[reason]} measured, ${number(limit)}${unitOf[reason]} allowed.`;
    },
    take: "Take it on",
    settle: "Settle",
    mute: "Mute",
    open: "Open its page",
    severe: "Severe",
    lesser: "Not severe",
    severity: "Severity",
    by: "Taken on by",
    nobody: "Nobody",
    times: "In the last 30 days",
    timesOf: (count: number) => (count === 1 ? "The first time" : `${count} times`),
    happened: "What happened",
    event: {
      raised: "The alert was raised",
      told: "The on-call phone and #on-call were told",
      tried: "Restarted the service, without success",
      seen: "Has seen it",
    } as Record<AlertEvent, string>,
    course: "Response of the last 3 hours",
    courseSentence: "About 180 ms, and no answer for the last 11 minutes.",
    alertAt: "Alert",
    taken: (name: string) => `You have taken on ${name}`,
    settled: (name: string) => `${name} is settled`,
    muteTitle: (name: string) => `Mute ${name}`,
    muteText: "Nobody is told about it until then. It stays in this list.",
    muteFor: "For",
    why: "Why",
    whyHelp: "The next person on call reads this.",
    whyExample: "The depot is closed for the move until Friday",
    muted: (name: string) => `${name} is muted`,
    takeMany: "Take on",
    settleMany: "Settle",
  },
  {
    title: "告警",
    facts: (open, taken) => `${number(open)} 条待处理，${number(taken)} 条处理中`,
    rules: "规则",
    filter: "筛选告警",
    search: "搜索告警",
    state: "状态",
    team: "团队",
    alert: "告警",
    since: "开始时间",
    none: "没有待处理的告警",
    noneText: "最近一条已在 40 分钟前解决，新的告警会自动出现在这里。",
    noMatch: "没有符合筛选条件的告警",
    pick: "选择一条告警",
    pickText: "这里会显示测量结果和可以采取的操作。",
    about: ({ subject }) => `${subject} 的告警`,
    says: ({ reason, value, limit }) => {
      if (reason === "certificate") return `证书将在 ${value} 天后到期，提前 ${limit} 天告警。`;
      if (reason === "down" || reason === "offline") {
        return `已有 ${Math.round(value / 60)} 分钟无响应，超过 ${Math.round(limit / 60)} 分钟即告警。`;
      }
      return `测得 ${number(value)}${unitOf[reason]}，上限为 ${number(limit)}${unitOf[reason]}。`;
    },
    take: "接手",
    settle: "解决",
    mute: "静音",
    open: "打开详情页",
    severe: "严重",
    lesser: "一般",
    severity: "级别",
    by: "处理人",
    nobody: "无人",
    times: "最近 30 天",
    timesOf: (count) => (count === 1 ? "首次出现" : `出现 ${count} 次`),
    happened: "处理过程",
    event: {
      raised: "触发告警",
      told: "已通知值班电话和 #on-call",
      tried: "尝试重启服务，未成功",
      seen: "已查看",
    },
    course: "最近 3 小时的响应时间",
    courseSentence: "约 180 毫秒，最近 11 分钟无响应。",
    alertAt: "告警",
    taken: (name) => `你已接手 ${name}`,
    settled: (name) => `${name} 已解决`,
    muteTitle: (name) => `将 ${name} 静音`,
    muteText: "在此期间不会通知任何人，告警仍保留在列表中。",
    muteFor: "时长",
    why: "原因",
    whyHelp: "下一位值班人员会看到。",
    whyExample: "仓库搬迁，周五之前关闭",
    muted: (name) => `${name} 已静音`,
    takeMany: "接手",
    settleMany: "解决",
  },
);
