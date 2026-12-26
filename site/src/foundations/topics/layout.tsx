import {
  Button,
  Code,
  FactList,
  Grid,
  Inline,
  ListDetail,
  NavList,
  Section,
  SegmentedControl,
  Split,
  Stack,
  Table,
} from "@openlinkos/livery";
import { type ReactNode, useState } from "react";
import { Stage } from "../../parts/Example.tsx";
import { Block } from "../../room.tsx";
import "../../room.css";
import { copy, useWords } from "../../words.ts";
import { PlainTable, Rules, type Topic } from "../topic.tsx";

const said = copy(
  {
    width: "Room",
    widths: { wide: "All of it", half: "A tablet", narrow: "A phone" },
    title: "Machines",
    facts: "Details",
    columns: ["Name", "Address", "Region", "CPU, %"],
    items: [
      ["Address", "10.0.4.12"],
      ["Region", "Frankfurt"],
      ["Owner", "Ada"],
    ],
    add: "Add machine",
    list: "List",
  },
  {
    width: "可用宽度",
    widths: { wide: "全部", half: "平板", narrow: "手机" },
    title: "机器",
    facts: "信息",
    columns: ["名称", "地址", "地区", "CPU，%"],
    items: [
      ["地址", "10.0.4.12"],
      ["地区", "法兰克福"],
      ["负责人", "Ada"],
    ],
    add: "添加机器",
    list: "列表",
  },
);

const machines = [
  { id: "api-gateway", address: "10.0.4.12", region: "fra-1", cpu: 34 },
  { id: "db-primary", address: "10.0.4.20", region: "fra-1", cpu: 71 },
  { id: "edge-sg", address: "10.2.0.8", region: "sin-2", cpu: 12 },
];

/** The same page in three widths. */
function Room() {
  const say = useWords(said);
  const [room, setRoom] = useState<keyof typeof say.widths>("wide");
  const [name = "", address = "", region = "", cpu = ""] = say.columns;
  return (
    <>
      <SegmentedControl
        label={say.width}
        items={(Object.keys(say.widths) as (keyof typeof say.widths)[]).map((id) => ({
          id,
          label: say.widths[id],
        }))}
        value={room}
        onValueChange={setRoom}
      />
      <Stage>
        <div className="given-room" data-room={room}>
          <Split
            side={
              <Section title={say.facts}>
                <FactList
                  items={say.items.map(([label = "", value]) => ({ id: label, label, value }))}
                />
              </Section>
            }
          >
            <Section title={say.title} actions={<Button icon="add">{say.add}</Button>}>
              <Table
                label={say.title}
                rows={machines}
                columns={[
                  { id: "name", label: name, cell: ({ id }) => id },
                  { id: "address", label: address, cell: (row) => <Code>{row.address}</Code> },
                  { id: "region", label: region, cell: (row) => row.region },
                  { id: "cpu", label: cpu, kind: "number", cell: (row) => row.cpu },
                ]}
              />
            </Section>
          </Split>
        </div>
      </Stage>
    </>
  );
}

const Blocks = ({ count }: { readonly count: number }) =>
  Array.from({ length: count }, (_, index) => <Block key={index}>{index + 1}</Block>);

function Shown({ children, name }: { readonly children: ReactNode; readonly name: string }) {
  return (
    <li>
      <Stage>{children}</Stage>
      <Code>{name}</Code>
    </li>
  );
}

/** What each of the components does with a few blocks. */
function Components() {
  const { list } = useWords(said);
  return (
    <ul className="arranged">
      <Shown name="Stack">
        <Stack gap="close">
          <Blocks count={3} />
        </Stack>
      </Shown>
      <Shown name="Inline">
        <Inline>
          <Blocks count={9} />
        </Inline>
      </Shown>
      <Shown name="Grid">
        <Grid columns="3" gap="close">
          <Blocks count={6} />
        </Grid>
      </Shown>
      <Shown name="Split">
        <Split gap="normal" side={<Block>2</Block>}>
          <Block>1</Block>
        </Split>
      </Shown>
      <Shown name="ListDetail">
        <ListDetail label={list} detail={<Block>2</Block>} onClose={() => {}}>
          <NavList
            label={list}
            current="1"
            items={["api-gateway", "db-primary", "edge-sg"].map((label, id) => ({
              id: String(id),
              label,
              href: "#components",
            }))}
          />
        </ListDetail>
      </Shown>
    </ul>
  );
}

export const topic: Topic = (language) =>
  language === "zh-CN"
    ? [
        {
          id: "components",
          title: "负责排版的组件",
          about:
            "只有它们管距离和宽度：Page、Stack、Inline、Grid、Split、ListDetail。项目里别的地方都不写。",
          body: <Components />,
        },
        {
          id: "room",
          title: "空间小了怎么办",
          about:
            "项目不为手机另写一份。组件看的是自己有多宽，不是窗口有多宽，放进窄栏里也一样。换个宽度看看：侧边移到下面，表格变成列表。",
          body: <Room />,
        },
        {
          id: "little",
          title: "每个组件在窄处的样子",
          body: (
            <PlainTable
              label="窄处的样子"
              columns={["组件", "空间小的时候"]}
              rows={[
                [<Code key="a">AppShell</Code>, "导航收进抽屉"],
                [<Code key="b">Split</Code>, "两部分上下排，先看的在上"],
                [<Code key="c">ListDetail</Code>, "两者只显示一个，带返回"],
                [
                  <Code key="d">Table</Code>,
                  "窄于 40rem 又放不下时变成列表，否则在自己里面横向滚动",
                ],
                [<Code key="e">Dialog</Code>, "占满整个窗口"],
                [<Code key="f">Field</Code>, "标签移到控件上方"],
                [<Code key="g">LineChart</Code>, "刻度和名称变少，图的高度不变"],
              ]}
            />
          ),
        },
        {
          id: "rules",
          title: "规则",
          body: (
            <Rules
              items={[
                "宽窗口里有的，窄窗口里也有，最多多按一下。",
                "页面自己从不横向滚动。代码、日志和图表可以在自己里面滚动。",
                "组件把所在的地方占满。想让表单窄一点，就让页面窄一点。",
              ]}
            />
          ),
        },
      ]
    : [
        {
          id: "components",
          title: "The components that arrange",
          about:
            "Page, Stack, Inline, Grid, Split and ListDetail are the only ones that know about distance and width. Nothing else in a project does.",
          body: <Components />,
        },
        {
          id: "room",
          title: "When there is little room",
          about:
            "A project writes nothing for phones. A component looks at the room that it has and not at the window, so the same holds in a narrow column. Change the width: the side goes below, and the table becomes a list.",
          body: <Room />,
        },
        {
          id: "little",
          title: "What each does with little room",
          body: (
            <PlainTable
              label="With little room"
              columns={["Component", "With little room"]}
              rows={[
                [<Code key="a">AppShell</Code>, "The navigation opens over the page"],
                [
                  <Code key="b">Split</Code>,
                  "Two parts under each other, first what is read first",
                ],
                [<Code key="c">ListDetail</Code>, "One of the two, with a way back"],
                [
                  <Code key="d">Table</Code>,
                  "Below 40rem, when it does not fit, a list. With more room it scrolls in itself",
                ],
                [<Code key="e">Dialog</Code>, "Fills the window"],
                [<Code key="f">Field</Code>, "The label stands above the control"],
                [<Code key="g">LineChart</Code>, "Fewer ticks and names, and the same height"],
              ]}
            />
          ),
        },
        {
          id: "rules",
          title: "Rules",
          body: (
            <Rules
              items={[
                "What is there in a wide window is there in a narrow one. It may take a press more.",
                "The page itself never moves sideways. Code, logs and charts may, in themselves.",
                "A component fills the room that it stands in. For a narrower form the page is made narrower.",
              ]}
            />
          ),
        },
      ];
