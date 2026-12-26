import {
  Button,
  Field,
  Inline,
  SegmentedControl,
  Select,
  Stack,
  Table,
  TextInput,
} from "@openlinkos/livery";
import { stack } from "@openlinkos/livery-spec";
import { useState } from "react";
import { Stage } from "../../parts/Example.tsx";
import { Block } from "../../room.tsx";
import "../../room.css";
import { rolesOf } from "../../style/roles.ts";
import { Ledger, Length } from "../../style/specimens.tsx";
import { copy, useWords } from "../../words.ts";
import { Rules, type Topic } from "../topic.tsx";

const gaps = Object.keys(stack.props.gap.values) as (keyof typeof stack.props.gap.values)[];
const said = copy(
  {
    pick: "Distance",
    blocks: ["Address", "Region", "Owner"],
    densities: { comfortable: "Comfortable", compact: "Compact" },
    name: "Name",
    region: "Region",
    regions: ["Frankfurt", "Singapore"],
    save: "Save",
    cancel: "Cancel",
    machines: "Machines",
    cpu: "CPU, %",
  },
  {
    pick: "距离",
    blocks: ["地址", "地区", "负责人"],
    densities: { comfortable: "宽松", compact: "紧凑" },
    name: "名称",
    region: "地区",
    regions: ["法兰克福", "新加坡"],
    save: "保存",
    cancel: "取消",
    machines: "机器",
    cpu: "CPU，%",
  },
);

/** The words for a distance, tried on three things under each other. */
function Gaps() {
  const { pick, blocks } = useWords(said);
  const [gap, setGap] = useState<(typeof gaps)[number]>("normal");
  return (
    <>
      <SegmentedControl
        label={pick}
        items={gaps.map((id) => ({ id, label: id }))}
        value={gap}
        onValueChange={setGap}
      />
      <Stage>
        <Stack gap={gap}>
          {blocks.map((block) => (
            <Block key={block}>{block}</Block>
          ))}
        </Stack>
      </Stage>
    </>
  );
}

/** The same form and the same table in both densities, beside each other. */
function Densities() {
  const say = useWords(said);
  return (
    <div className="both">
      {(["comfortable", "compact"] as const).map((density) => (
        <section
          key={density}
          className="both-one"
          data-density={density}
          aria-label={say.densities[density]}
        >
          <Stack gap="wide">
            <h3>{say.densities[density]}</h3>
            <Field label={say.name}>
              <TextInput defaultValue="api-gateway" />
            </Field>
            <Field label={say.region}>
              <Select
                defaultValue="0"
                items={say.regions.map((label, id) => ({ id: String(id), label }))}
              />
            </Field>
            <Inline>
              <Button intent="primary">{say.save}</Button>
              <Button>{say.cancel}</Button>
            </Inline>
            <Table
              label={say.machines}
              rows={[
                { id: "api-gateway", cpu: 34 },
                { id: "db-primary", cpu: 71 },
                { id: "edge-sg", cpu: 12 },
              ]}
              columns={[
                { id: "name", label: say.name, cell: ({ id }) => id },
                { id: "cpu", label: say.cpu, kind: "number", cell: ({ cpu }) => cpu },
              ]}
            />
          </Stack>
        </section>
      ))}
    </div>
  );
}

export const topic: Topic = (language, style) => {
  const isChinese = language === "zh-CN";
  const lengths = (roles: readonly string[]) => (
    <Ledger style={style} roles={roles} show={(role) => <Length role={role} />} />
  );
  return [
    {
      id: "words",
      title: isChinese ? "距离是一个词" : "A distance is a word",
      about: isChinese
        ? "选哪个词，看几样东西关系有多近，不看留多少空好看。每个词具体是多少，由风格定。"
        : "The word is chosen by how closely things belong together, and not by how much room looks right. How much it is, the style says.",
      body: <Gaps />,
    },
    {
      id: "distances",
      title: isChinese ? "间距" : "Distances",
      body: lengths(rolesOf("space.")),
    },
    {
      id: "sizes",
      title: isChinese ? "尺寸" : "Sizes",
      about: isChinese
        ? "控件、行和图标的高度，侧栏和页面的宽度。"
        : "How high controls, rows and icons are, and how wide the sidebar and a page.",
      body: lengths(["size.control", "size.row", "size.icon"]),
    },
    {
      id: "density",
      title: isChinese ? "两种密度" : "Two densities",
      about: isChinese
        ? "左右是同一段代码。紧凑密度只改高度和留白，字号不变，能按的地方不小于 24 × 24 像素。整个产品由 LiveryProvider 的 density 决定，局部可以在元素上写 data-density。"
        : "The same code on both sides. Compact changes heights and room, never the size of the type, and what one presses stays at least 24 by 24 pixels. The density of LiveryProvider holds for the whole product, data-density on an element for what is in it.",
      body: <Densities />,
    },
    {
      id: "rules",
      title: isChinese ? "规则" : "Rules",
      body: (
        <Rules
          items={
            isChinese
              ? [
                  "距离属于东西之间，不属于东西本身：组件外面没有 margin，由装着它的容器决定。",
                  "不用空元素撑开，不用换行撑开。",
                  "如果某套风格里这个词看着不对，那是风格错了，或者词选错了，不在页面里改数字。",
                ]
              : [
                  "Distance is between things and never on them: a component has no margin around it, and what contains it decides.",
                  "No empty elements for distance, and no line breaks for it.",
                  "If the result looks wrong in one style, the style is wrong, or the word is. The page does not get a number.",
                ]
          }
        />
      ),
    },
  ];
};
