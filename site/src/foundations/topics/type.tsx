import { Table } from "@openlinkos/livery";
import { Stage } from "../../parts/Example.tsx";
import { Letters } from "../../style/specimens.tsx";
import { copy, useWords } from "../../words.ts";
import { Rules, type Topic } from "../topic.tsx";

const rows = copy(
  { label: "Traffic", name: "Service", figure: "Requests" },
  { label: "流量", name: "服务", figure: "请求数" },
);

/** Figures under each other: every digit is as wide as every other. */
function Figures() {
  const { label, name, figure } = useWords(rows);
  return (
    <Stage>
      <Table
        label={label}
        rows={[
          { id: "api", value: 1_284_117 },
          { id: "web", value: 911_111 },
          { id: "worker", value: 40_808 },
        ]}
        columns={[
          { id: "name", label: name, cell: ({ id }) => id },
          {
            id: "figure",
            label: figure,
            kind: "number",
            cell: ({ value }) => value.toLocaleString("en"),
          },
        ]}
      />
    </Stage>
  );
}

export const topic: Topic = (language, style) =>
  language === "zh-CN"
    ? [
        {
          id: "roles",
          title: "文字的角色",
          about:
            "文字按用途分角色，页面从不写字号。右边是字号/行高和字重，单位是像素，取自你现在穿的风格。",
          body: <Letters style={style} />,
        },
        {
          id: "chinese",
          title: "中文和拉丁字母放在一起",
          about: "同一个角色，两种文字用同一套取值。中文不加字距，不用斜体，行高不小于 1.3。",
          body: (
            <div className="scripts">
              <p lang="zh-CN">磁盘已用 91%，照这个速度，周四会写满。先清掉三十天前的备份。</p>
              <p lang="en">
                The disk is 91% full. At this rate it is full on Thursday. Remove the backups that
                are older than thirty days first.
              </p>
            </div>
          ),
        },
        {
          id: "figures",
          title: "数字对齐",
          about: "表格、指标和时间里的数字等宽，上下能对齐，变化时也不会左右跳。",
          body: <Figures />,
        },
        {
          id: "limits",
          title: "底线",
          body: (
            <Rules
              items={[
                "任何文字都不小于 11 像素，紧凑密度下也一样。",
                "字体有两种：正文和代码。文件随风格包一起安装，不从别处加载；没有中文字形的，接着用系统里的中文字体。",
                "机器写出来的内容用等宽字体：ID、版本、命令、日志。",
                "字比框长就换行。只有表格这类一行就是重点的地方才截断，并且总有办法看到全文。",
              ]}
            />
          ),
        },
      ]
    : [
        {
          id: "roles",
          title: "The roles",
          about:
            "A page says what a text is for and never writes a size. On the right stand size/line height and weight, in pixels, from the style that you wear now.",
          body: <Letters style={style} />,
        },
        {
          id: "chinese",
          title: "Chinese beside Latin",
          about:
            "Both scripts take the same role with the same values. Chinese has no tracking and no italics, and its lines are at least 1.3 high.",
          body: (
            <div className="scripts">
              <p lang="en">
                The disk is 91% full. At this rate it is full on Thursday. Remove the backups that
                are older than thirty days first.
              </p>
              <p lang="zh-CN">磁盘已用 91%，照这个速度，周四会写满。先清掉三十天前的备份。</p>
            </div>
          ),
        },
        {
          id: "figures",
          title: "Figures line up",
          about:
            "In tables, tiles and times every digit is as wide as every other. They stand under each other, and nothing jumps when one changes.",
          body: <Figures />,
        },
        {
          id: "limits",
          title: "What always holds",
          body: (
            <Rules
              items={[
                "No text is smaller than 11 pixels, in the compact density as well.",
                "A style has two families, for text and for code. They are installed with it, and nothing is loaded from elsewhere. What they have no letters for, such as Chinese, stands in the fonts of the system.",
                "What a machine wrote stands in letters of one width: an ID, a version, a command, a log.",
                "Text wraps. It is cut only where one line is the point, as in a table, and then there is a way to read all of it.",
              ]}
            />
          ),
        },
      ];
