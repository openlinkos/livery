import { counts } from "virtual:counts";
import { Button, CodeBlock, EmptyState, SegmentedControl, Table } from "@openlinkos/livery";
import { useState } from "react";
import { Stage } from "../../parts/Example.tsx";
import { copy, useWords } from "../../words.ts";
import { PlainTable, Rules, type Topic } from "../topic.tsx";

const conditions = copy(
  {
    pick: "Condition",
    of: { full: "Usual", busy: "Loading", empty: "Empty", error: "Failed", stale: "Out of date" },
    label: "Machines",
    columns: ["Name", "Region", "CPU, %"],
    regions: { fra: "Frankfurt", sin: "Singapore" },
    none: "No machines yet",
    noneIs: "Add the first one, and it is listed here with what it does.",
    add: "Add machine",
    error: "The server did not answer within 30 seconds.",
  },
  {
    pick: "情形",
    of: { full: "平常", busy: "加载中", empty: "空", error: "失败", stale: "数据过期" },
    label: "机器",
    columns: ["名称", "地区", "CPU，%"],
    regions: { fra: "法兰克福", sin: "新加坡" },
    none: "还没有机器",
    noneIs: "添加第一台，它和它的状态就列在这里。",
    add: "添加机器",
    error: "服务器 30 秒内没有响应。",
  },
);

const machines = [
  { id: "api-gateway", region: "fra", cpu: 34 },
  { id: "db-primary", region: "fra", cpu: 71 },
  { id: "edge-sg", region: "sin", cpu: 12 },
] as const;

/** One table in every condition that it can get into. */
function Conditions() {
  const say = useWords(conditions);
  const [is, setIs] = useState<keyof typeof say.of>("full");
  const [name = "", region = "", cpu = ""] = say.columns;
  return (
    <>
      <SegmentedControl
        label={say.pick}
        items={(Object.keys(say.of) as (keyof typeof say.of)[]).map((id) => ({
          id,
          label: say.of[id],
        }))}
        value={is}
        onValueChange={setIs}
      />
      <Stage>
        <Table
          label={say.label}
          rows={is === "full" || is === "stale" ? machines : []}
          columns={[
            { id: "name", label: name, cell: ({ id }) => id },
            { id: "region", label: region, cell: (row) => say.regions[row.region] },
            { id: "cpu", label: cpu, kind: "number", cell: (row) => row.cpu },
          ]}
          busy={is === "busy"}
          {...(is === "error" && { error: say.error, onRetry: () => setIs("full") })}
          {...(is === "stale" && { stale: true })}
          empty={
            <EmptyState
              reason="nothing-yet"
              title={say.none}
              description={say.noneIs}
              actions={
                <Button intent="primary" onPress={() => setIs("full")}>
                  {say.add}
                </Button>
              }
            />
          }
        />
      </Stage>
    </>
  );
}

export const topic: Topic = (language) =>
  language === "zh-CN"
    ? [
        {
          id: "who",
          title: "谁决定什么",
          about:
            "写页面的是 Agent，看页面的是人，中间隔着一份约定。项目说每样东西是什么，组件管它怎么运作，风格管它长什么样。",
          body: (
            <PlainTable
              label="谁决定什么"
              columns={["由谁决定", "决定什么"]}
              rows={[
                ["项目", "一样东西是什么、说什么：文字、数据、意图、状态，以及东西之间有多近。"],
                ["组件", "它做什么、键盘怎么操作、读屏软件听到什么、空间小时怎么变。"],
                ["风格", "看得见的一切：颜色、字体、间距、尺寸、形状、层次、动效、图标。"],
              ]}
            />
          ),
        },
        {
          id: "meaning",
          title: "页面写含义，不写外观",
          about:
            "没有 className，没有 style，没有颜色和尺寸。下面三个按钮只差一个词，换一套风格，这个词就换一个样子。",
          body: <Meaning words={["创建机器", "取消", "删除机器"]} />,
        },
        {
          id: "conditions",
          title: "每种情形都是组件的一部分",
          about:
            "列表会空、会加载、会失败、会过期。项目只说现在是哪一种，页面不用为它另写一段。换一换试试。",
          body: <Conditions />,
        },
        {
          id: "missing",
          title: "说不出来，是缺了一个词",
          about:
            "如果项目非得说明某样东西长什么样才行，那就是规范少了一个词、一个组件或一个部件。补到规范里，不在页面里绕过去。",
        },
        {
          id: "checked",
          title: "机器能查的，就让机器查",
          about:
            "规则写在规范的数据里，文档里的表格从数据生成。组件和风格在真实浏览器里过检查套件，页面用一条命令查。",
          body: (
            <Rules
              items={[
                "组件都要过同一组通用检查：部件和状态、对比度、焦点、从右到左、320 像素宽的窗口、动效。",
                `每套风格还要另过一组：${counts.roles} 个 token 角色是否齐全、两种明暗下的对比度、图表里相邻两条线能不能分清。`,
                <CodeBlock key="check" kind="command" code="livery check src/pages" />,
              ]}
            />
          ),
        },
      ]
    : [
        {
          id: "who",
          title: "Who decides what",
          about:
            "An agent writes the page and a person looks at it, with an agreement in between. The project says what each thing is, the component how it works, the style what it looks like.",
          body: (
            <PlainTable
              label="Who decides what"
              columns={["Decided by", "What"]}
              rows={[
                [
                  "The project",
                  "What a thing is and what it says: its words, its data, its intent, its status, and how closely things belong together.",
                ],
                [
                  "The component",
                  "What it does, what the keyboard does, what a screen reader hears, how it adapts to little room.",
                ],
                [
                  "The style",
                  "Everything one sees: colour, type, distance, size, shape, height, movement, icons.",
                ],
              ]}
            />
          ),
        },
        {
          id: "meaning",
          title: "A page says what is meant, and not how it looks",
          about:
            "There is no className, no style, no colour and no size. These three buttons differ by one word, and another style gives that word another look.",
          body: <Meaning words={["Create machine", "Cancel", "Delete machine"]} />,
        },
        {
          id: "conditions",
          title: "Every condition is part of the component",
          about:
            "A list is empty, loads, fails and gets old. The project says which it is, and the page has no code of its own for it. Try them.",
          body: <Conditions />,
        },
        {
          id: "missing",
          title: "What cannot be said is a missing word",
          about:
            "If a project has to say how something looks, the specification lacks a word, a component or a part. It is added there, and not worked around in the page.",
        },
        {
          id: "checked",
          title: "What a machine can check, a machine checks",
          about:
            "The rules are data, and the tables of the documents are written from it. Components and styles go through a suite in a real browser. A page is checked with one command.",
          body: (
            <Rules
              items={[
                "Every component goes through the same checks: parts and states, contrast, focus, right to left, a window of 320 pixels, movement.",
                `Every style goes through a set of its own: whether all ${counts.roles} token roles have a value, their contrast in light and dark, whether neighbouring lines of a chart can be told apart.`,
                <CodeBlock key="check" kind="command" code="livery check src/pages" />,
              ]}
            />
          ),
        },
      ];

function Meaning({ words: [create, cancel, remove] }: { readonly words: readonly string[] }) {
  return (
    <div className="example">
      <Stage>
        <div className="row">
          <Button intent="primary">{create ?? ""}</Button>
          <Button>{cancel ?? ""}</Button>
          <Button intent="danger">{remove ?? ""}</Button>
        </div>
      </Stage>
      <CodeBlock
        code={`<Button intent="primary">${create}</Button>\n<Button>${cancel}</Button>\n<Button intent="danger">${remove}</Button>`}
      />
    </div>
  );
}
