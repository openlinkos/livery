import {
  areas,
  go,
  pages,
  setQuery,
  text,
  useAddress,
  useExperiments,
} from "@openlinkos/livery-example";
import { NotDrawn } from "../../../preview/src/content.tsx";
import { Button } from "../components/button.tsx";
import { Link } from "../components/link.tsx";

/** The frame and the first list are drawn. `/orders` breaks, and `/parts` shows one of the two components. */
export function App() {
  const { path } = useAddress();
  if (path.startsWith("/parts")) return <Parts name={path.split("/")[2]} />;
  return (
    <>
      <a href="#page">{text.frame.skip}</a>
      <nav aria-label={text.frame.functions}>
        {areas.flatMap((area) =>
          area.pages.map((page) => (
            <span key={page.key}>
              <Link to={page.path}>{page.label}</Link>{" "}
            </span>
          )),
        )}
      </nav>
      <main id="page" tabIndex={-1}>
        <Page path={path} />
      </main>
    </>
  );
}

function Page({ path }: { path: string }) {
  if (path === "/experiments") return <Experiments />;
  if (path === "/orders") throw new Error("The orders are broken on purpose.");
  return <NotDrawn />;
}

function Experiments() {
  const { query } = useAddress();
  const words = text.experiments;
  const wanted = query.get("q") ?? "";
  const shown = useExperiments().filter((one) =>
    one.name.toLowerCase().includes(wanted.toLowerCase()),
  );
  return (
    <>
      <h1>{pages.find((one) => one.path === "/experiments")?.label}</h1>
      <input
        type="search"
        aria-label={words.search}
        value={wanted}
        onChange={(event) => setQuery({ q: event.target.value })}
      />
      {shown.length === 0 && (
        <p>
          {words.noMatch} <Button press={() => setQuery({ q: null })}>{text.clear}</Button>
        </p>
      )}
      <table>
        <tbody>
          {shown.map((one) => (
            <tr key={one.id} onClick={() => go(`/experiments/${one.id}`)}>
              <td>
                <Link to={`/experiments/${one.id}`}>{one.name}</Link>
              </td>
              <td>{words.states[one.state]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Parts({ name }: { name?: string }) {
  return (
    <main>
      <h1>Link</h1>
      {(!name || name === "link") && (
        <section data-part="link">
          <Link to="/experiments">{text.experiments.title}</Link>
        </section>
      )}
    </main>
  );
}
