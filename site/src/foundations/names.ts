import { counts } from "virtual:counts";
import { copy } from "../words.ts";

type Language = "en" | "zh-CN";
const named = <Id extends string>(
  id: Id,
  en: string,
  zh: string,
  line: ReturnType<typeof copy<string>>,
) => ({
  id,
  href: id === "motion" ? "/motion" : `/foundations/${id}`,
  title: (language: Language) => (language === "zh-CN" ? zh : en),
  line: (language: Language) => (language === "zh-CN" ? line.zh : line.en),
});

/** What everything else rests on, in the order in which one reads it. */
export const foundations = [
  named(
    "principles",
    "Principles",
    "原则",
    copy("Who decides what: the project, the component, the style.", "项目、组件、风格各管什么。"),
  ),
  named(
    "colour",
    "Colour",
    "颜色",
    copy(
      "Every colour by what it is for, in light and in dark.",
      "每种颜色按用途命名，浅色深色各一份。",
    ),
  ),
  named(
    "type",
    "Type",
    "字体",
    copy("The roles of text, from a figure to a caption.", "文字有哪些角色，从大数字到小注。"),
  ),
  named(
    "space",
    "Space and density",
    "间距与密度",
    copy(
      "Distances are words, and a denser page is one setting.",
      "距离用词来说，换密度只改一处设置。",
    ),
  ),
  named(
    "shape",
    "Corners, lines, height",
    "圆角、线与层次",
    copy(
      "What a panel, a control and something that floats look like.",
      "面板、控件和浮层各长什么样。",
    ),
  ),
  named(
    "icons",
    "Icons",
    "图标",
    copy("Named by what they mean. The style draws them.", "按含义取名，由风格来画。"),
  ),
  named(
    "modes",
    "Light, dark, automatic",
    "浅色、深色与自动",
    copy(
      "Two sets of values for the same roles, and the colours of the system.",
      "同一组角色有两套取值，也照顾系统的高对比度。",
    ),
  ),
  named(
    "motion",
    "Movement",
    "动效",
    copy(
      `${counts.moments} moments in which something moves, each to be tried.`,
      `${counts.moments} 个会动的时刻，每个都能当场试。`,
    ),
  ),
  named(
    "layout",
    "Layout",
    "布局",
    copy(
      "The components that arrange all others, in a wide window and a narrow one.",
      "负责排版的几个组件，宽窗口窄窗口都一样写。",
    ),
  ),
  named(
    "words",
    "Content and wording",
    "文案",
    copy("What a button, an error and an empty list say.", "按钮、错误、空列表里该写什么。"),
  ),
  named(
    "accessibility",
    "Accessibility",
    "无障碍",
    copy(
      "What holds for every component, and which check measures it.",
      "每个组件都要做到什么，由哪项检查来量。",
    ),
  ),
  named(
    "languages",
    "Languages and direction",
    "语言与书写方向",
    copy(
      "One page in English, Chinese, German and Arabic.",
      "同一个页面，英文、中文、德文、阿拉伯文。",
    ),
  ),
] as const;
