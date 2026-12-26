import { Button, EmptyState, Link, Table } from "@openlinkos/livery";
import { type Moment, moments } from "@openlinkos/livery-spec";
import { useState } from "react";
import { momentsInChinese } from "../docs/chinese.ts";
import { shown, useMachines } from "../docs/moments.tsx";
import { Others } from "../foundations/Others.tsx";
import { useLooks } from "../looks.ts";
import { Doc } from "../parts/Doc.tsx";
import { Example } from "../parts/Example.tsx";
import { Live } from "../parts/Live.tsx";
import type { PageProps } from "../routes.ts";
import { copy, parts, useWords } from "../words.ts";
import "../room.css";

const words = copy(
  {
    description:
      "Every moment that a component can have, as each style shows it. You decide how much moves, with the control at the top or in the settings of your system.",
    more: "What a style writes for each",
    next: "From page to page",
    nextIs:
      "Press a row. Its name becomes the title of the next page, and goes back into its row on the way back.",
    whole: "Fill the window",
    machines: "Machines",
    nothing: "Nothing yet",
    nothingIs: "What stands in for something else comes and goes like everything else.",
    find: "Find nothing, or everything",
    found: "Found machines",
    none: "No machine has this name",
  },
  {
    description:
      "组件会动的每个时刻，看每套风格各自怎么处理。动多少由使用的人决定：右上角可以选，系统里的设置也算数。",
    more: "风格怎么写每个时刻",
    next: "从一页到另一页",
    nextIs: "按一行。它的名字会变成下一页的标题，返回时再回到那一行。",
    whole: "占满窗口",
    machines: "机器",
    nothing: "空状态",
    nothingIs: "临时替代内容的部分，来去和别的内容一样。",
    find: "找不到，或全部找到",
    found: "找到的机器",
    none: "没有机器叫这个名字",
  },
);

const all = Object.keys(moments) as Moment[];

/** Every moment in which something moves, each to be seen as often as one likes. */
export default function MotionPage(_: PageProps) {
  const say = useWords(words);
  const { motion, foundations } = useWords(parts);
  const { language } = useLooks().place.view;
  const nameOf = (moment: Moment) => (language === "zh-CN" ? momentsInChinese[moment][0] : moment);
  return (
    <Doc
      title={motion}
      description={
        <>
          {say.description} <Link href="/spec/motion">{say.more}</Link>
        </>
      }
      up={{ href: "/foundations", label: foundations }}
      places={[
        ...all.map((moment) => ({ id: moment, title: nameOf(moment) })),
        { id: "from-page-to-page", title: say.next },
        { id: "nothing-yet", title: say.nothing },
      ]}
    >
      {all.map((moment) => (
        <Demo key={moment} moment={moment} />
      ))}
      <Example
        id="from-page-to-page"
        title={say.next}
        about={say.nextIs}
        action={<Button href="/pages/console/machines">{say.whole}</Button>}
        bare
      >
        <Live path="/pages/console/machines" label={say.machines} />
      </Example>
      <Emptied />
      <Others id="motion" />
    </Doc>
  );
}

function Demo({ moment }: { readonly moment: Moment }) {
  const { language } = useLooks().place.view;
  const { replay, look, Show } = shown[moment];
  const [round, setRound] = useState(0);
  const [title, is, what, again] =
    language === "zh-CN"
      ? momentsInChinese[moment]
      : [moment, moments[moment].description, look, replay];
  return (
    <Example
      id={moment}
      title={title}
      about={language === "zh-CN" ? is + what : `${is} ${what}`}
      {...(replay && { action: <Button onPress={() => setRound(round + 1)}>{again}</Button> })}
    >
      <div data-shown={moment}>
        <Show round={round} />
      </div>
    </Example>
  );
}

function Emptied() {
  const say = useWords(words);
  const { rows, columns } = useMachines();
  const [isEmpty, setEmpty] = useState(false);
  return (
    <Example
      id="nothing-yet"
      title={say.nothing}
      about={say.nothingIs}
      action={<Button onPress={() => setEmpty(!isEmpty)}>{say.find}</Button>}
    >
      <Table
        label={say.found}
        rows={isEmpty ? [] : rows}
        columns={columns}
        empty={<EmptyState reason="no-match" title={say.none} />}
      />
    </Example>
  );
}
