import { rolesOf } from "../../style/roles.ts";
import { Series } from "../../style/Series.tsx";
import { Chips, Ledger, Palette } from "../../style/specimens.tsx";
import type { Language, Topic } from "../topic.tsx";

const groups: readonly {
  readonly id: string;
  readonly roles: readonly string[];
  readonly en: readonly [title: string, about: string];
  readonly zh: readonly [title: string, about: string];
}[] = [
  {
    id: "surfaces",
    roles: rolesOf("color.surface."),
    en: [
      "Surfaces",
      "What things stand on. A light style need not make panels lighter than the page, and a dark one need not either.",
    ],
    zh: ["表面", "东西放在什么上面。浅色风格的面板不一定比页面亮，深色也一样。"],
  },
  {
    id: "text",
    roles: rolesOf("color.text.", "color.border."),
    en: [
      "Text and lines",
      "Three strengths of text, all of them readable at 4.5:1 on every surface. The subtle one is quieter and not weaker.",
    ],
    zh: [
      "文字与线",
      "文字分三档，在每种表面上对比度都不低于 4.5:1。最轻的一档只是更安静，不是更难读。",
    ],
  },
  {
    id: "action",
    roles: rolesOf("color.primary.", "color.accent."),
    en: [
      "Main action and accent",
      "Primary is the one action that a page is about. Accent is the colour by which one knows the product: links, and what is switched on.",
    ],
    zh: [
      "主要操作与强调色",
      "primary 只给一页里最主要的那个操作。accent 是认出产品的颜色：链接，和打开着的东西。",
    ],
  },
  {
    id: "pointer",
    roles: ["color.focus", "color.hover", "color.selection", "color.scrim"],
    en: [
      "Focus, pointer, selection",
      "Three things that are often mixed up, each with a ground of its own.",
    ],
    zh: ["焦点、指向、选中", "三件常被混在一起的事，各有各的底色。"],
  },
  {
    id: "status",
    roles: rolesOf("color.status."),
    en: [
      "Status",
      "Five conditions with four colours each: words, a quiet ground, a mark, and the words on that mark. Colour is never the only sign: a status has a word or a shape as well.",
    ],
    zh: [
      "状态",
      "五种状态，每种四个颜色：文字、浅底、标记，以及标记上的文字。颜色从来不是唯一的信号，状态总还有一个词或一个形状。",
    ],
  },
];

const terminal = rolesOf("color.terminal.");
/** What the terminal itself has, beside the colours of the programs in it. */
const itsOwn = /ground$|cursor|selection/;

export const topic: Topic = (language: Language, style) => {
  const isChinese = language === "zh-CN";
  return [
    {
      id: "all",
      title: isChinese ? "一眼看全" : "All of them at once",
      about: isChinese
        ? "左边浅色，右边深色。用的都是下面这些角色。"
        : "Light on the left, dark on the right. They are the roles that follow below.",
      body: <Palette />,
    },
    ...groups.map(({ id, roles, en, zh }) => {
      const [title, about] = isChinese ? zh : en;
      return {
        id,
        title,
        about,
        body: (
          <Ledger
            style={style}
            roles={roles}
            show={(role) => <Chips role={role} />}
            withNever
            inBoth
          />
        ),
      };
    }),
    {
      id: "charts",
      title: isChinese ? "图表" : "Charts",
      about: isChinese
        ? "六个颜色，顺序固定，相邻两个对色觉异常的人也分得清。第七条线起合成「其他」。"
        : "Six colours in a fixed order. Neighbours can be told apart without red or green cones as well. From the seventh line on it is “Other”.",
      body: (
        <>
          <Series />
          <Ledger
            style={style}
            roles={rolesOf("color.chart.")}
            show={(role) => <Chips role={role} />}
            inBoth
          />
        </>
      ),
    },
    {
      id: "terminal",
      title: isChinese ? "终端" : "Terminal",
      about: isChinese
        ? "命令行程序自己会用的十六种颜色，加上底色、光标和选区。"
        : "The sixteen colours that programs of the command line use, with ground, cursor and selection.",
      body: (
        <>
          <Ledger
            style={style}
            roles={terminal.filter((role) => itsOwn.test(role))}
            show={(role) => <Chips role={role} />}
            inBoth
          />
          <ul className="ansi">
            {terminal
              .filter((role) => !itsOwn.test(role))
              .map((role) => (
                <li key={role}>
                  <Chips role={role} />
                  <code>{role.split(".").at(-1)}</code>
                </li>
              ))}
          </ul>
        </>
      ),
    },
  ];
};
