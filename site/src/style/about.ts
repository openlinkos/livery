import { useLooks } from "../looks.ts";
import { type Copy, copy } from "../words.ts";

/** What a style is to Livery. How far it is, the suite says, see measured.ts. */
export type State = "official" | "base" | "new";

const states: Readonly<Record<string, State>> = {
  folio: "official",
  nacre: "official",
  base: "base",
};

export const stateOf = (name: string): State => states[name] ?? "new";

/** What the site says about a style. Its decisions stand in its own DESIGN.md. */
export interface About {
  /** What one sees first, in a sentence. */
  readonly line: string;
  /** Where it fits. */
  readonly fits: string;
}

const known: Readonly<Record<string, Copy<About>>> = {
  folio: copy<About>(
    {
      line: "One sheet, ruled rows from edge to edge, words in ink. Colour appears where something can be followed, is chosen, or needs somebody.",
      fits: "Consoles that are mostly lists: machines, access, records.",
    },
    {
      line: "一整张纸，行线从左边画到右边，字是墨色的。只有能点开的、选中的、需要人处理的地方才有颜色。",
      fits: "以列表为主的控制台：机器、权限、记录。",
    },
  ),
  nacre: copy<About>(
    {
      line: "Thin planes with exact edges, set close. One light falls on what somebody has to see: where one is, what is chosen, what is wrong.",
      fits: "Consoles that are open all day and watch something that runs: monitors, alerts, jobs.",
    },
    {
      line: "很薄的平面，边线准确，排得紧。光只照到需要看见的地方：现在在哪儿、选中了什么、哪里出了问题。",
      fits: "整天开着、盯着东西运行的控制台：监控、告警、任务。",
    },
  ),
  base: copy<About>(
    {
      line: "Grey, one blue and the fonts of the system. It shows that every component works before a style has decided anything.",
      fits: "Writing a style, and running the checks. A product should wear a style.",
    },
    {
      line: "灰色、一种蓝色和系统字体。用来说明在任何风格介入之前，每个组件都已经能用。",
      fits: "写新风格的时候，还有跑检查的时候。产品应当穿上一套风格。",
    },
  ),
};

/** What the manifest of each style says of it, for one that has no words here yet. */
const manifests = import.meta.glob<string>("../../../styles/*/manifest.json", {
  import: "description",
  eager: true,
});

export function useAbout(): (name: string) => About {
  const { language } = useLooks().place.view;
  return (name) => {
    const { en, zh } = known[name] ?? {};
    const said = language === "zh-CN" ? zh : en;
    return said ?? { line: manifests[`../../../styles/${name}/manifest.json`] ?? "", fits: "" };
  };
}
