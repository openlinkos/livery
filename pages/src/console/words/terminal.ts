import { copy } from "../copy.ts";

export const terminalWords = copy(
  {
    label: (name: string) => `Shell on ${name}`,
    lost: "The connection to db-primary was lost at 11:24. The shell has ended, and what ran in it as well.",
    watching: (name: string) => `You are watching the shell of ${name}`,
    watchingText: "It has the size of the other window. What you type is not sent.",
    ask: "Ask for the keyboard",
    replay: "Session of March 12, 11:02",
    replayFacts: "Recorded for the audit log",
    audit: "Audit log",
    by: "By",
    machine: "Machine",
    length: "Length",
    result: "Ended",
    ended: "By the person",
  },
  {
    label: (name) => `${name} 的终端`,
    lost: "与 db-primary 的连接于 11:24 断开，终端及其中运行的程序均已结束。",
    watching: (name) => `你正在观看 ${name} 的终端`,
    watchingText: "画面大小与对方的窗口一致，你输入的内容不会发送。",
    ask: "请求键盘控制",
    replay: "3 月 12 日 11:02 的会话",
    replayFacts: "为审计日志录制",
    audit: "审计日志",
    by: "操作者",
    machine: "机器",
    length: "时长",
    result: "结束方式",
    ended: "由操作者结束",
  },
);
