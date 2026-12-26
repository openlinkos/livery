import type { MessageOverrides } from "@openlinkos/livery";
import {
  Amount,
  Button,
  Field,
  Inline,
  LiveryProvider,
  Pagination,
  SegmentedControl,
  Stack,
  StatusBadge,
  Table,
  TextInput,
  Time,
} from "@openlinkos/livery";
import { useLayoutEffect, useState } from "react";
import { useLooks } from "../../looks.ts";
import { Stage } from "../../parts/Example.tsx";
import { programOf } from "../../styles.ts";
import { copy, useWords } from "../../words.ts";
import { Rules, type Topic } from "../topic.tsx";

interface Page {
  readonly name: string;
  readonly title: string;
  readonly columns: readonly [string, string, string, string];
  readonly states: readonly [string, string];
  readonly field: string;
  readonly add: string;
  readonly cancel: string;
  /** What the components say by themselves, where Livery does not have the language. */
  readonly messages?: MessageOverrides;
}

/** A page of a product, written by its project in four languages. */
const pages: Readonly<Record<string, Page>> = {
  en: {
    name: "English",
    title: "Backups",
    columns: ["Machine", "Status", "Size", "Finished"],
    states: ["Done", "Failed"],
    field: "Name of the next one",
    add: "Start backup",
    cancel: "Cancel",
  },
  "zh-CN": {
    name: "中文",
    title: "备份",
    columns: ["机器", "状态", "大小", "完成时间"],
    states: ["完成", "失败"],
    field: "下一次备份的名称",
    add: "开始备份",
    cancel: "取消",
  },
  de: {
    name: "Deutsch",
    title: "Sicherungen",
    columns: ["Maschine", "Zustand", "Größe", "Abgeschlossen"],
    states: ["Fertig", "Fehlgeschlagen"],
    field: "Name der nächsten Sicherung",
    add: "Sicherung starten",
    cancel: "Abbrechen",
    messages: { "Pagination.range": "{from}–{to} von {count}" },
  },
  ar: {
    name: "العربية",
    title: "النسخ الاحتياطية",
    columns: ["الجهاز", "الحالة", "الحجم", "انتهت"],
    states: ["اكتملت", "فشلت"],
    field: "اسم النسخة التالية",
    add: "بدء النسخ",
    cancel: "إلغاء",
    messages: { "Pagination.range": "{from}–{to} من {count}" },
  },
};

const pick = copy({ language: "Language" }, { language: "语言" });

/** The same code with the words of four languages. */
function Same() {
  const { language: label } = useWords(pick);
  const { place, worn } = useLooks();
  const [of, setOf] = useState("ar");
  const page = pages[of] ?? pages.en;
  // A project has one LiveryProvider, and it writes its language on the document. This page has a
  // second one for the specimen, so the document gets its own back before anything is painted.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = place.view.language;
    root.dir = worn.direction;
  }, [of, place.view.language, worn.direction]);
  if (!page) return null;
  const [name, state, size, end] = page.columns;
  const [done, failed] = page.states;
  return (
    <>
      <SegmentedControl
        label={label}
        items={Object.entries(pages).map(([id, { name }]) => ({ id, label: name }))}
        value={of}
        onValueChange={setOf}
      />
      <Stage>
        <div lang={of} dir={of === "ar" ? "rtl" : "ltr"}>
          <LiveryProvider
            style={programOf(place.view.style)}
            locale={of}
            timeZone="UTC"
            motion={worn.motion}
            {...(page.messages && { messages: page.messages })}
          >
            <Stack gap="wide">
              <Table
                label={page.title}
                rows={[
                  { id: "db-primary", ok: true, size: 48_216_000_000, at: "2026-12-25T02:14:00Z" },
                  { id: "edge-sg", ok: false, size: 1_536_000_000, at: "2026-12-24T22:40:00Z" },
                ]}
                columns={[
                  { id: "name", label: name, cell: ({ id }) => id },
                  {
                    id: "state",
                    label: state,
                    cell: ({ ok }) => (
                      <StatusBadge status={ok ? "success" : "danger"} label={ok ? done : failed} />
                    ),
                  },
                  {
                    id: "size",
                    label: size,
                    kind: "number",
                    cell: ({ size }) => <Amount value={size} measure="bytes" />,
                  },
                  { id: "end", label: end, cell: ({ at }) => <Time at={at} format="exact" /> },
                ]}
              />
              <Pagination label={page.title} count={1284} pageSize={50} defaultPage={2} />
              <Field label={page.field}>
                <TextInput />
              </Field>
              <Inline>
                <Button intent="primary" icon="forward">
                  {page.add}
                </Button>
                <Button>{page.cancel}</Button>
              </Inline>
            </Stack>
          </LiveryProvider>
        </div>
      </Stage>
    </>
  );
}

export const topic: Topic = (language) =>
  language === "zh-CN"
    ? [
        {
          id: "same",
          title: "同一个页面，四种语言",
          about:
            "项目传入翻译好的文字，日期、数字和单位由浏览器按语言来写。阿拉伯文从右往左，侧边、箭头和进度都跟着翻过来，机器名和时间轴不翻。",
          body: <Same />,
        },
        {
          id: "own",
          title: "组件自己会说的话",
          about:
            "「在新标签页打开」「没有匹配的内容」这样的短句，英文和中文已经写好。其他语言用 LiveryProvider 的 messages 传入，没有传的用英文。每个组件的页面都列出了它会说的话。",
        },
        {
          id: "rules",
          title: "规则",
          body: (
            <Rules
              items={[
                "翻译后的文字可能是英文的三倍长，也可能只有三分之一。所以文字会换行，不会撑坏页面。",
                "名字里可能没有空格，也可能只有一个字。检查套件用很长的名字和中文试过每个组件。",
                "样式里不写左和右，只写起点和终点。代码、日志和时间的方向在任何语言里都不变。",
                "时间按 LiveryProvider 的 timeZone 写。不设就用浏览器的时区。",
              ]}
            />
          ),
        },
      ]
    : [
        {
          id: "same",
          title: "One page in four languages",
          about:
            "The project passes words that are translated. The browser writes dates, figures and units for the language. Arabic runs from right to left, and sides, arrows and progress turn around with it. The names of machines and the axis of time do not.",
          body: <Same />,
        },
        {
          id: "own",
          title: "What a component says by itself",
          about:
            "Short phrases such as “Opens in a new tab” or “Nothing matches” are there in English and Chinese. For other languages they are given to LiveryProvider as messages, and what is not given stays English. The page of each component lists its own.",
        },
        {
          id: "rules",
          title: "Rules",
          body: (
            <Rules
              items={[
                "Translated text can be three times as long as English, or a third. So text wraps, and the page holds.",
                "A name can be without spaces, or a single letter. The suite tries every component with very long names and with Chinese.",
                "A style sheet says start and end, never left and right. Code, logs and time keep their direction in every language.",
                "Times are written for the timeZone of LiveryProvider, and without one for that of the browser.",
              ]}
            />
          ),
        },
      ];
