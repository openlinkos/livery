import { useLooks } from "../looks.ts";
import "./shot.css";
import { type Kind, kinds, nameOf } from "../shots.ts";

/** Written by scripts/shots.ts. Without it the site is built all the same, and has no pictures. */
const [version] = Object.values(
  import.meta.glob<string>("../shots.generated.json", { eager: true, import: "version" }),
);

interface ShotProps {
  readonly screen: string;
  readonly style: string;
  readonly kind: Kind;
  /** Left out, the picture follows the page. */
  readonly mode?: "light" | "dark";
  /** Left out, that of the page. */
  readonly language?: "en" | "zh-CN";
  /** What it shows. Empty when the words beside it say so. */
  readonly alt: string;
  /** How wide it is on the page, as in `sizes` of an `img`. */
  readonly sizes?: string;
  /** It is on the first screen of the page. */
  readonly first?: boolean;
}

/**
 * A picture of a screen. For a page that follows the system there are two, and the browser fetches
 * only the one that is seen: a picture that is `lazy` and not displayed is never asked for.
 */
export function Shot({ screen, style, kind, mode, language, alt, sizes, first }: ShotProps) {
  const { view } = useLooks().place;
  const { width, height, scales } = kinds[kind];
  const spoken = language ?? view.language;
  const sources = (one: string) =>
    scales.map((scale) => {
      const wide = Math.round(width * scale);
      const name = nameOf(kind, { screen, style, mode: one, language: spoken }, wide);
      return { wide, src: `/assets/shots/${version}/${name}` };
    });
  const picture = (one: "light" | "dark") => {
    const all = sources(one);
    return (
      <img
        key={one}
        className={`shot-${one}`}
        src={all[0]?.src}
        {...(all.length > 1 && { srcSet: all.map(({ wide, src }) => `${src} ${wide}w`).join() })}
        {...(sizes && { sizes })}
        width={width}
        height={height}
        alt={alt}
        loading="lazy"
        decoding="async"
        {...(first && { fetchPriority: "high" as const })}
      />
    );
  };
  if (!version) return <span className="shot shot-missing">{screen}</span>;
  return (
    <span className={mode ? "shot" : "shot shot-follows"}>
      {mode ? picture(mode) : [picture("light"), picture("dark")]}
    </span>
  );
}
