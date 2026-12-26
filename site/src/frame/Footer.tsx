import { family } from "../brand/family.ts";
import { Mark } from "../brand/Mark.tsx";
import { To } from "../parts/To.tsx";
import { copy, parts, useWords } from "../words.ts";
import { areas } from "./Header.tsx";
import { Stamp } from "./Stamp.tsx";

const words = copy(
  {
    is: "The UI layer for projects written by coding agents.",
    livery: "Livery",
    licence: "Code under MIT",
  },
  { is: "编码 Agent 所写项目的界面层。", livery: "Livery", licence: "代码采用 MIT 许可" },
);

/** Where everything is, here and on the other sites of the family, and which version this is. */
export function Footer() {
  const { is, livery, licence } = useWords(words);
  const names = useWords(parts);
  const { projects, services, company, resources, by, privacy } = useWords(family);
  const own = areas.map(([id, href]) => ({ label: names[id], href }));
  const lists = [
    {
      title: livery,
      entries: [
        ...own,
        { label: names.agents, href: "/agents" },
        { label: names.changes, href: "/changes" },
      ],
    },
    projects,
    services,
    company,
    resources,
  ];
  return (
    <footer className="foot">
      <div className="band">
        <div className="foot-top">
          <div className="foot-brand">
            <To href="/" className="head-brand">
              <Mark />
              <span>Livery</span>
            </To>
            <p>{is}</p>
            <p>{by}</p>
          </div>
          <div className="foot-lists">
            {lists.map(({ title, entries }) => (
              <section key={title}>
                <h2>{title}</h2>
                <ul>
                  {entries.map(({ href, label }) => (
                    <li key={href}>
                      <To href={href}>{label}</To>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
        <div className="foot-end">
          <p>
            <span>© 2026 LinkOS</span>
            <span>{licence}</span>
            <To href={privacy.href}>{privacy.label}</To>
          </p>
          <Stamp />
        </div>
      </div>
    </footer>
  );
}
