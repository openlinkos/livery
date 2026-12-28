import { useAddress } from "@openlinkos/livery-example";
import { NotDrawn } from "../../../preview/src/content.tsx";

/**
 * The example application in this style. No page of it is drawn yet: at each address `NotDrawn` shows the
 * questions, the data, the words and the tests of that page. Draw the frame around it first, then put your
 * pages in its place, one address after the other. When none is left, take the import out.
 */
export function App() {
  const { path } = useAddress();
  switch (path) {
    // case "/experiments":
    //   return <Experiments />;
    default:
      return (
        <main>
          <NotDrawn />
        </main>
      );
  }
}
