import { Button, Card, Inline, Menu, Popover, Stack, Tooltip } from "@openlinkos/livery";
import { Stage } from "../../parts/Example.tsx";
import { rolesOf } from "../../style/roles.ts";
import { Corner, Ledger, Line, Shade } from "../../style/specimens.tsx";
import { copy, useWords } from "../../words.ts";
import type { Topic } from "../topic.tsx";

const said = copy(
  {
    card: "db-primary",
    about: "Frankfurt, 16 GB",
    menu: "Actions",
    entries: ["Restart", "Rename", "Archive"],
    more: "Details",
    details: "The last backup ended at 02:14, with 48 files.",
    hint: "Backed up at 02:14",
    point: "Point at this",
  },
  {
    card: "db-primary",
    about: "法兰克福，16 GB",
    menu: "操作",
    entries: ["重启", "重命名", "归档"],
    more: "详情",
    details: "上次备份 02:14 结束，共 48 个文件。",
    hint: "02:14 备份过",
    point: "指向这里",
  },
);

/** What lies on the page, and what opens above it. */
function Heights() {
  const say = useWords(said);
  return (
    <Stage>
      <Stack gap="wide">
        <Card title={say.card} description={say.about} />
        <Inline>
          <Menu
            trigger={<Button>{say.menu}</Button>}
            items={say.entries.map((label, id) => ({ id: String(id), label }))}
          />
          <Popover trigger={<Button>{say.more}</Button>} title={say.card}>
            {say.details}
          </Popover>
          <Tooltip text={say.hint}>
            <Button emphasis="quiet">{say.point}</Button>
          </Tooltip>
        </Inline>
      </Stack>
    </Stage>
  );
}

export const topic: Topic = (language, style) => {
  const isChinese = language === "zh-CN";
  return [
    {
      id: "corners",
      title: isChinese ? "圆角" : "Corners",
      about: isChinese
        ? "三档，按东西的大小用：标记最小，控件居中，面板最大。里面的角不比外面的大。"
        : "Three, by how large a thing is: a mark, a control, a panel. A corner inside is never rounder than the one around it.",
      body: (
        <Ledger style={style} roles={rolesOf("radius.")} show={(role) => <Corner role={role} />} />
      ),
    },
    {
      id: "lines",
      title: isChinese ? "线" : "Lines",
      about: isChinese
        ? "页面里只有一种细线，用在行与行之间、面板四周。能输入的东西用更深的那一种。"
        : "A page has one kind of line, between rows and around panels. What one enters into has the stronger one.",
      body: (
        <Ledger style={style} roles={rolesOf("stroke.")} show={(role) => <Line role={role} />} />
      ),
    },
    {
      id: "shadows",
      title: isChinese ? "阴影" : "Shadows",
      about: isChinese
        ? "后两种阴影只给浮在页面上方的东西，越高的影子越大。"
        : "The last two are only for what lies above the page. What lies higher has the larger one.",
      body: (
        <Ledger style={style} roles={rolesOf("shadow.")} show={(role) => <Shade role={role} />} />
      ),
    },
    {
      id: "heights",
      title: isChinese ? "层次" : "What lies above what",
      about: isChinese
        ? "卡片在页面里，菜单和弹出面板在页面上，对话框最高，下面还有一层遮罩。在任何明暗下，浮着的东西四边都要能和下面分开。打开看看。"
        : "A card is in the page, a menu and a popover above it, and a dialog highest, with a scrim below it. In light and in dark, what floats can be told from what is under it on every side. Open them.",
      body: <Heights />,
    },
  ];
};
