import { useLooks } from "./looks.ts";

/** The same words in both languages. They stand in the file of the page that says them. */
export interface Copy<Words> {
  readonly en: Words;
  readonly zh: Words;
}

export const copy = <Words>(en: Words, zh: NoInfer<Words>): Copy<Words> => ({ en, zh });

export function useWords<Words>({ en, zh }: Copy<Words>): Words {
  return useLooks().place.view.language === "zh-CN" ? zh : en;
}

/** What the areas of the site are called: in the head, in titles and in links to them. */
export const parts = copy(
  {
    start: "Get started",
    foundations: "Foundations",
    components: "Components",
    patterns: "Patterns",
    examples: "Examples",
    styles: "Styles",
    motion: "Movement",
    spec: "Specification",
    agents: "For agents",
    changes: "Changes",
    neutral: "No style",
  },
  {
    start: "开始使用",
    foundations: "设计基础",
    components: "组件",
    patterns: "模式",
    examples: "示例",
    styles: "风格",
    motion: "动效",
    spec: "规范",
    agents: "给 Agent",
    changes: "更新记录",
    neutral: "无风格",
  },
);
