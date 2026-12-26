import { Button, Code, IconButton, Shortcut, Table } from "@openlinkos/livery";
import { useState } from "react";
import { Stage } from "../../parts/Example.tsx";
import { copy, useWords } from "../../words.ts";
import { PlainTable, Rules, type Topic } from "../topic.tsx";

const said = copy(
  {
    label: "Machines",
    name: "Name",
    remove: (name: string) => `Delete ${name}`,
    back: "Put them back",
  },
  { label: "机器", name: "名称", remove: (name: string) => `删除 ${name}`, back: "全部放回" },
);
const names = ["api-gateway", "db-primary", "db-replica", "edge-sg", "web-1"];

/** Rows that can be deleted with the keyboard, one after the other. */
function Leaving() {
  const say = useWords(said);
  const [rows, setRows] = useState(names);
  return (
    <Stage>
      <Table
        label={say.label}
        rows={rows.map((id) => ({ id }))}
        columns={[{ id: "name", label: say.name, cell: ({ id }) => id }]}
        rowActions={({ id }) => (
          <IconButton
            icon="delete"
            label={say.remove(id)}
            onPress={() => setRows((now) => now.filter((one) => one !== id))}
          />
        )}
        empty={<Button onPress={() => setRows(names)}>{say.back}</Button>}
      />
    </Stage>
  );
}

const key = (keys: string) => <Shortcut key={keys} keys={keys} />;

export const topic: Topic = (language) =>
  language === "zh-CN"
    ? [
        {
          id: "holds",
          title: "每个组件都做到的",
          about:
            "最低标准是 WCAG 2.2 的 AA 级。右边是量它的那项检查，在真实浏览器里跑，浅色深色各一遍。",
          body: (
            <PlainTable
              label="做到什么，怎么查"
              columns={["要求", "检查"]}
              rows={[
                ["文字对比度 4.5:1，大字 3:1，指针指着的时候也一样", <Code key="1">contrast</Code>],
                ["输入框的边、每个有含义的标记，对比度 3:1", <Code key="2">edge</Code>],
                ["焦点看得见：变化 3:1，至少相当于一圈 1 像素的线", <Code key="3">focus</Code>],
                ["系统强制颜色时，每种状态仍然分得清", <Code key="4">look</Code>],
                ["能按的地方不小于 24 × 24 像素", <Code key="5">target</Code>],
                ["320 像素宽的窗口里没有东西伸出去", <Code key="6">reflow</Code>],
                ["要求减少动效时，只有透明度变化", <Code key="7">less</Code>],
                ["axe 在两种明暗下都没有发现问题", <Code key="8">accessibility</Code>],
              ]}
            />
          ),
        },
        {
          id: "keyboard",
          title: "只用键盘",
          about:
            "每个组件的页面都列出它的按键。选项很多的东西对 Tab 来说只是一站，里面用方向键走，所以走过一个表格不用按一百次。",
          body: (
            <PlainTable
              label="常用按键"
              columns={["按键", "作用"]}
              rows={[
                [key("Tab"), "到下一个能操作的东西"],
                [key("Enter"), "打开链接，按下按钮，选中列表里标着的那一项"],
                [key("Escape"), "关掉最上面的那一层，焦点回到打开它的地方"],
                [key("Down"), "在菜单、列表、标签页里移动"],
              ]}
            />
          ),
        },
        {
          id: "leaving",
          title: "焦点不会丢",
          about:
            "用键盘删掉一行，焦点去下一行，不会回到页面开头。用 Tab 走到一个删除按钮，按几次回车试试。",
          body: <Leaving />,
        },
        {
          id: "composing",
          title: "输入法",
          about:
            "正在选字时的回车和 Escape 属于输入法：不会提交表单，不会关掉对话框，也不会选中选项。所有组件用的是同一个判断，Safari 的先后次序也算在内。",
        },
        {
          id: "project",
          title: "还需要项目自己做的",
          body: (
            <Rules
              items={[
                "给每个控件一个名字。没有名字的组件在开发时会在控制台里提醒。",
                "每页只有一个一级标题，标题按层次来。",
                "图片说明内容，装饰的图片留空。",
                "机器查不出话说得清不清楚。用读屏软件走一遍最重要的几步。",
              ]}
            />
          ),
        },
      ]
    : [
        {
          id: "holds",
          title: "What holds for every component",
          about:
            "The least is WCAG 2.2, level AA. On the right stands the check that measures it, in a real browser, in light and in dark.",
          body: (
            <PlainTable
              label="What holds, and what checks it"
              columns={["What holds", "Check"]}
              rows={[
                [
                  "Text has 4.5:1, large text 3:1, also under the pointer",
                  <Code key="1">contrast</Code>,
                ],
                [
                  "The edge of an input and every mark with a meaning has 3:1",
                  <Code key="2">edge</Code>,
                ],
                [
                  "The focus can be seen: a change of 3:1, as large as a line of one pixel around it",
                  <Code key="3">focus</Code>,
                ],
                [
                  "With the colours of the system every condition can still be told",
                  <Code key="4">look</Code>,
                ],
                ["What one presses is at least 24 by 24 pixels", <Code key="5">target</Code>],
                ["Nothing sticks out of a window of 320 pixels", <Code key="6">reflow</Code>],
                [
                  "Whoever asks for less movement sees things fade, and no more",
                  <Code key="7">less</Code>,
                ],
                ["axe finds nothing in light and in dark", <Code key="8">accessibility</Code>],
              ]}
            />
          ),
        },
        {
          id: "keyboard",
          title: "With the keyboard alone",
          about:
            "The page of each component lists its keys. Something with many entries is one stop for Tab, with arrow keys inside, so nobody presses Tab a hundred times to get past a table.",
          body: (
            <PlainTable
              label="Keys that are the same everywhere"
              columns={["Key", "What it does"]}
              rows={[
                [key("Tab"), "Goes to the next thing that can be used"],
                [key("Enter"), "Follows a link, presses a button, takes the entry that is marked"],
                [
                  key("Escape"),
                  "Closes the topmost layer, and the focus goes back to what opened it",
                ],
                [key("Down"), "Moves in a menu, a list, a row of tabs"],
              ]}
            />
          ),
        },
        {
          id: "leaving",
          title: "The focus is not lost",
          about:
            "Delete a row with the keyboard, and the focus goes to the next one and not to the top of the page. Go to one of these buttons with Tab, and press Enter a few times.",
          body: <Leaving />,
        },
        {
          id: "composing",
          title: "Input methods",
          about:
            "While somebody picks a Chinese, Japanese or Korean word, Enter and Escape belong to the input method. They send no form, close no dialog and pick no option. Every component asks the same function, which knows the order of events in Safari as well.",
        },
        {
          id: "project",
          title: "What is left to the project",
          body: (
            <Rules
              items={[
                "Give every control a name. A component without one says so on the console while developing.",
                "One heading of the first level on a page, and the others in their order.",
                "A picture says what it shows. One that only decorates has an empty text.",
                "No machine hears whether words are clear. Go through the most important steps with a screen reader.",
              ]}
            />
          ),
        },
      ];
