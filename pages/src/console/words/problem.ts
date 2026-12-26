import { copy } from "../copy.ts";

export const problemWords = copy(
  {
    missing: "There is no such page",
    missingText: "The address may have a mistake in it, or what was here has been deleted.",
    closed: "You cannot see this",
    closedText:
      "Only the team Platform has access to the vault Break glass. Tomasz Wierling can add you to it.",
    failed: "This page could not be shown",
    failedText: "The mistake is ours, and it was reported. The rest of the console works.",
    report: "Number of the report",
    overview: "To the overview",
    ask: "Ask for access",
    other: "Sign in as somebody else",
    status: "How the service is doing",
  },
  {
    missing: "页面不存在",
    missingText: "地址可能有误，或原有内容已被删除。",
    closed: "你无权查看此内容",
    closedText:
      "只有 Platform 团队可以访问密钥库 Break glass，Tomasz Wierling 可以将你加入该团队。",
    failed: "无法显示此页面",
    failedText: "这是我们的问题，已自动上报。控制台的其他部分可以正常使用。",
    report: "报告编号",
    overview: "返回概览",
    ask: "申请权限",
    other: "使用其他账号登录",
    status: "查看服务状态",
  },
);
