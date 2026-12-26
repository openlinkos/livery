import { type ComponentName, components, hyphenate } from "@openlinkos/livery-spec";
import { summaries } from "../docs/chinese.ts";
import { useLooks } from "../looks.ts";
import { kindOfPart } from "../shots.ts";
import { Shot } from "./Shot.tsx";
import { To } from "./To.tsx";

interface PartTilesProps {
  readonly names: readonly ComponentName[];
  /** Left out, that of the page. */
  readonly style?: string;
  /** Many beside each other, with nothing but their names. */
  readonly small?: boolean;
}

/** Components as they look in the style, each leading to its page. */
export function PartTiles({ names, style, small }: PartTilesProps) {
  const { view } = useLooks().place;
  const tile = (name: ComponentName) => {
    const id = hyphenate(name);
    return (
      <li key={name}>
        <To href={`/components/${id}`} className="tile">
          <Shot
            kind={kindOfPart(id)}
            screen={id}
            style={style ?? view.style}
            // The words of the examples are English on every page.
            language="en"
            alt=""
          />
          <span>
            <strong>{name}</strong>{" "}
            {!small && (view.language === "zh-CN" ? summaries[name] : components[name].summary)}
          </span>
        </To>
      </li>
    );
  };
  return <ul className={small ? "tiles tiles-small" : "tiles"}>{names.map(tile)}</ul>;
}
