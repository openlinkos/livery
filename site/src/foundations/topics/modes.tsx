import {
  Button,
  Callout,
  CodeBlock,
  Inline,
  Meter,
  SegmentedControl,
  Stack,
  Stat,
  StatusBadge,
} from "@openlinkos/livery";
import { useLooks } from "../../looks.ts";
import { choices } from "../../place.ts";
import { Both } from "../../style/specimens.tsx";
import { copy, useWords } from "../../words.ts";
import { Rules, type Topic } from "../topic.tsx";

const said = copy(
  {
    disk: "Disk",
    of: "Disk used",
    free: "43 GB left",
    up: "Up",
    slow: "Slow",
    warn: "The disk is full on Thursday",
    warnIs: "At the rate of the last seven days.",
    clean: "Remove old backups",
    later: "Later",
    mode: "Mode of this site",
    modes: { auto: "Automatic", light: "Light", dark: "Dark" },
  },
  {
    disk: "磁盘",
    of: "磁盘已用",
    free: "还剩 43 GB",
    up: "正常",
    slow: "偏慢",
    warn: "磁盘周四会写满",
    warnIs: "按最近七天的速度算。",
    clean: "清掉旧备份",
    later: "稍后",
    mode: "这个网站的明暗",
    modes: { auto: "自动", light: "浅色", dark: "深色" },
  },
);

/** A piece of a page in light and in dark. */
function Pair() {
  const say = useWords(said);
  return (
    <Both>
      <Stack gap="wide">
        <Inline distribute="between">
          <Stat label={say.disk} value={91} measure="percent" reference={say.free} />
          <StatusBadge status="warning" label={say.slow} />
        </Inline>
        <Meter label={say.of} value={91} max={100} status="warning" />
        <Callout status="warning" title={say.warn}>
          {say.warnIs}
        </Callout>
        <Inline>
          <Button intent="primary">{say.clean}</Button>
          <Button>{say.later}</Button>
        </Inline>
      </Stack>
    </Both>
  );
}

function Mode() {
  const { place, choose } = useLooks();
  const say = useWords(said);
  return (
    <SegmentedControl
      label={say.mode}
      items={choices.mode.map((id) => ({ id, label: say.modes[id] }))}
      value={place.view.mode}
      onValueChange={(mode) => choose({ mode })}
    />
  );
}

const code = `<LiveryProvider style={style} mode="system">
  <App />
</LiveryProvider>`;

export const topic: Topic = (language) =>
  language === "zh-CN"
    ? [
        {
          id: "both",
          title: "同一段代码，两套取值",
          about: "页面不知道自己是浅色还是深色。每个颜色角色在风格里有两个值，换明暗就是换这一列。",
          body: <Pair />,
        },
        {
          id: "automatic",
          title: "自动",
          about:
            'mode="system" 跟着系统走，傍晚系统变深，页面也跟着变。写 light 或 dark 就固定住。在这里换，整个网站都会变。',
          body: (
            <div className="example">
              <Mode />
              <CodeBlock code={code} />
            </div>
          ),
        },
        {
          id: "forced",
          title: "系统的高对比度",
          about:
            "在 Windows 的对比度主题里，颜色由用户自己定，风格的颜色全部让位。这时每个状态仍然要分得清：选中的有边框，焦点有轮廓，标记画成实心或空心。检查套件会在这种模式下截图对比。",
        },
        {
          id: "rules",
          title: "规则",
          body: (
            <Rules
              items={[
                "对比度要求在浅色和深色里分别计算，两边都要达到。",
                "深色不是把浅色反过来。风格分别给值，图表和状态的颜色也一样。",
                "元素上写 data-mode，就能让页面里的一块固定成浅色或深色，上面的样张就是这样做的。",
              ]}
            />
          ),
        },
      ]
    : [
        {
          id: "both",
          title: "The same code with two sets of values",
          about:
            "A page does not know whether it is light or dark. Each role of a colour has two values in the style, and a change of mode is a change of column.",
          body: <Pair />,
        },
        {
          id: "automatic",
          title: "Automatic",
          about:
            'With mode="system" the page follows the system, also when that turns dark in the evening. With light or dark it stays. What you pick here holds for the whole site.',
          body: (
            <div className="example">
              <Mode />
              <CodeBlock code={code} />
            </div>
          ),
        },
        {
          id: "forced",
          title: "The colours of the system",
          about:
            "In a contrast theme of Windows the person decides about the colours, and those of the style step back. Every condition can still be told: what is chosen has an edge, the focus an outline, a mark is filled or hollow. The suite compares pictures in this mode as well.",
        },
        {
          id: "rules",
          title: "Rules",
          body: (
            <Rules
              items={[
                "What a contrast has to be is computed in light and in dark, and has to hold in both.",
                "Dark is not light turned around. The style gives each its values, those of charts and conditions too.",
                "With data-mode on an element a part of a page stays light or dark. The specimens above are made that way.",
              ]}
            />
          ),
        },
      ];
