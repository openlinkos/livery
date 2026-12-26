import { Button, CodeBlock, Icon, IconButton } from "@openlinkos/livery";
import { type IconName, icons } from "@openlinkos/livery-spec";
import { useLooks } from "../../looks.ts";
import { Stage } from "../../parts/Example.tsx";
import "../../style/specimens.css";
import { Rules, type Topic } from "../topic.tsx";

const names = Object.keys(icons) as IconName[];

/** The icons of one group, each with the word that the code uses for it. */
const Group = ({ group }: { readonly group: string }) => (
  <ul className="glyphs">
    {names
      .filter((name) => icons[name].group === group)
      .map((name) => (
        <li key={name}>
          <Icon name={name} />
          <code>{name}</code>
        </li>
      ))}
  </ul>
);

function Use() {
  const { language } = useLooks().place.view;
  const [restart, remove] =
    language === "zh-CN" ? ["重启", "删除机器"] : ["Restart", "Delete machine"];
  return (
    <div className="example">
      <Stage>
        <div className="row">
          <Button icon="refresh">{restart}</Button>
          <IconButton icon="delete" label={remove} />
        </div>
      </Stage>
      <CodeBlock
        code={`<Button icon="refresh">${restart}</Button>\n<IconButton icon="delete" label="${remove}" />`}
      />
    </div>
  );
}

export const topic: Topic = (language) => {
  const isChinese = language === "zh-CN";
  const groups = isChinese
    ? { action: "操作", direction: "方向", state: "状态", object: "对象" }
    : { action: "Actions", direction: "Directions", state: "Conditions", object: "Things" };
  const count = (group: string) => names.filter((name) => icons[name].group === group).length;
  return [
    {
      id: "meaning",
      title: isChinese ? "按含义取名" : "Named by what they mean",
      about: isChinese
        ? "代码里写 delete，不写 trash。画成什么样是风格的事：换一套，下面的图形全换，名字一个不动。"
        : "The code says delete and not trash. What is drawn is up to the style: in another one every picture below is another, and no name.",
      body: <Use />,
    },
    ...(Object.keys(groups) as (keyof typeof groups)[]).map((group) => ({
      id: group,
      title: `${groups[group]} (${count(group)})`,
      body: <Group group={group} />,
    })),
    {
      id: "rules",
      title: isChinese ? "规则" : "Rules",
      body: (
        <Rules
          items={
            isChinese
              ? [
                  "没有合适的名字，就不用图标。新名字要改规范，因为每套风格都得画它。",
                  "只有图标的按钮用 IconButton，它的 label 会读出来，指向时也看得到。",
                  "沿着文字方向的图标，在从右到左的语言里会翻过来。",
                  "名字写错是类型错误，livery check 会说出该用哪一个。",
                ]
              : [
                  "If no name fits, there is no icon. A new name is a change of the specification, because every style has to draw it.",
                  "A button with nothing but an icon is an IconButton. Its label is read out, and shown to whoever points at it.",
                  "An icon that points along the text is mirrored where text runs from right to left.",
                  "A wrong name is a type error, and livery check says which icon is meant.",
                ]
          }
        />
      ),
    },
  ];
};
