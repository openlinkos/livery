import { SegmentedControl } from "@openlinkos/livery";
import { useLooks } from "../looks.ts";
import { Soon } from "../parts/Soon.tsx";
import { offered, ready } from "../styles.ts";
import { copy, useWords } from "../words.ts";
import { useStyleNames } from "./style-choice.tsx";

const words = copy({ style: "Style" }, { style: "风格" });

/**
 * What the site wears. It stands at the top of every page, because the whole site changes with it and
 * not only an example.
 */
export function StyleSwitch() {
  const { place, choose, fetching } = useLooks();
  const { style } = useWords(words);
  const names = useStyleNames();
  const worn = fetching ?? place.view.style;
  const items = names.filter(({ id }) => offered.includes(id) || id === worn);
  // Fetched when somebody is about to choose it.
  const near = () => {
    for (const { id } of items) void ready(id).catch(() => {});
  };
  return (
    <Soon className="style-switch" load={near}>
      <SegmentedControl
        label={style}
        items={items}
        value={worn}
        onValueChange={(name) => choose({ style: name })}
      />
    </Soon>
  );
}
