import { copy, number } from "../copy.ts";
import type { MonitorEvent } from "../data/monitors.ts";

const reasons = {
  en: {
    timeout: "No answer within 10 seconds",
    refused: "Connection refused",
    status: "It answered with 503",
  },
  zh: { timeout: "10 秒内无响应", refused: "连接被拒绝", status: "返回了 503" },
};

/** What a monitor and the people around it did, in words. */
export const happeningWords = copy(
  {
    title: (event: MonitorEvent): string => {
      if (event.kind === "recovered") return "Answers again as usual";
      if (event.kind === "slow") return `Answered slowly: ${number(event.response)} ms`;
      if (event.kind === "down") return reasons.en[event.reason];
      if (event.kind === "deployed") return `Deployed ${event.version}`;
      if (event.kind === "changed") {
        return `Changed the interval from ${event.from} to ${event.to} seconds`;
      }
      return "Paused the monitor";
    },
    after: "It took",
  },
  {
    title: (event) => {
      if (event.kind === "recovered") return "已恢复正常响应";
      if (event.kind === "slow") return `响应缓慢：${number(event.response)} 毫秒`;
      if (event.kind === "down") return reasons.zh[event.reason];
      if (event.kind === "deployed") return `部署了 ${event.version}`;
      if (event.kind === "changed") return `检查间隔由 ${event.from} 秒改为 ${event.to} 秒`;
      return "暂停了监控项";
    },
    after: "持续时间",
  },
);
