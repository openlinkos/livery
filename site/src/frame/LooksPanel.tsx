import { Field, Popover, type PopoverProps, SegmentedControl, Stack } from "@openlinkos/livery";
import { useLooks } from "../looks.ts";
import { choices } from "../place.ts";
import { copy, useWords } from "../words.ts";
import { useStyleNames } from "./style-choice.tsx";

type Choice = keyof typeof choices;

const words = copy(
  {
    title: "How it looks",
    style: "Style",
    names: {
      mode: "Mode",
      density: "Density",
      language: "Language",
      direction: "Direction",
      motion: "Movement",
    } satisfies Record<Choice, string>,
    values: {
      auto: "Auto",
      light: "Light",
      dark: "Dark",
      comfortable: "Comfortable",
      compact: "Compact",
      en: "English",
      "zh-CN": "简体中文",
      ltr: "Left to right",
      rtl: "Right to left",
      full: "Full",
      reduced: "Reduced",
      none: "None",
    },
  },
  {
    title: "外观",
    style: "风格",
    names: {
      mode: "明暗",
      density: "密度",
      language: "语言",
      direction: "方向",
      motion: "动效",
    },
    values: {
      auto: "自动",
      light: "浅色",
      dark: "深色",
      comfortable: "宽松",
      compact: "紧凑",
      en: "English",
      "zh-CN": "简体中文",
      ltr: "从左到右",
      rtl: "从右到左",
      full: "完整",
      reduced: "减弱",
      none: "关闭",
    },
  },
);

type LooksPanelProps = Pick<PopoverProps, "trigger"> & {
  readonly open: boolean;
  readonly onOpen: (open: boolean) => void;
};

/** Everything about the look that one can choose. */
export default function LooksPanel({ trigger, open, onOpen }: LooksPanelProps) {
  const { place, choose, fetching } = useLooks();
  const { title, style, names, values } = useWords(words);
  return (
    <Popover title={title} trigger={trigger} open={open} onOpenChange={onOpen}>
      <Stack gap="normal">
        <Field label={style}>
          <SegmentedControl
            items={useStyleNames()}
            value={fetching ?? place.view.style}
            onValueChange={(name) => choose({ style: name })}
          />
        </Field>
        {(Object.keys(choices) as Choice[]).map((key) => (
          <Field key={key} label={names[key]}>
            <SegmentedControl
              items={choices[key].map((id) => ({ id, label: values[id] }))}
              value={place.view[key]}
              onValueChange={(value) => choose({ [key]: value })}
            />
          </Field>
        ))}
      </Stack>
    </Popover>
  );
}
