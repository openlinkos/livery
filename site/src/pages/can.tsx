import type { Capability, StylePage } from "../model.ts";
import { useAround } from "./context.tsx";
import { Line } from "./markdown.tsx";

/**
 * What people can do in a style, by the kinds of page. What is done in another way or not at all is read without a
 * press, because by that a person chooses. The whole list of a kind unfolds.
 */
export function Can({
  groups,
  lang,
}: {
  groups: StylePage["capabilities"]["groups"];
  /** The language of the reasons, when it is not that of the page. */
  lang: string | undefined;
}) {
  const { words } = useAround();
  const line = ({ name, what, how, why }: Capability) => (
    <li key={name} data-how={how}>
      <Sign how={how} />
      <span>
        <Line>{what}</Line>
        {how !== "has" && <b>{words.style.how[how]}</b>}
        {why && <span lang={lang}>{why}</span>}
      </span>
    </li>
  );
  return (
    <ul className="site-can">
      {groups.map(({ title, lines }) => {
        const apart = lines.filter((one) => one.how !== "has");
        const done = lines.filter((one) => one.how !== "has-not").length;
        return (
          <li key={title}>
            <details>
              <summary>
                <strong>{title}</strong>
                <span className="site-can-bars" aria-hidden="true">
                  {lines.map((one) => (
                    <i key={one.name} data-how={one.how} />
                  ))}
                </span>
                <span>{words.style.canCounted(done, lines.length)}</span>
              </summary>
              <ul>{lines.filter((one) => one.how === "has").map(line)}</ul>
            </details>
            {apart.length > 0 && <ul>{apart.map(line)}</ul>}
          </li>
        );
      })}
    </ul>
  );
}

/** A tick, a way around, or a stroke. The word beside it says the same. */
const Sign = ({ how }: Pick<Capability, "how">) => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    {how === "has" && <path d="M3.5 8.4 6.6 11.3 12.5 5" />}
    {how === "stands-in" && <path d="M2.5 11h4.2c4.4 0 1.4-6 6.6-6M10.6 2.4 13.3 5l-2.7 2.6" />}
    {how === "has-not" && <path d="M4 8h8" />}
  </svg>
);
