import { go, href, onHistory, useAddress } from "@openlinkos/livery-example";
import { useEffect } from "react";
import { NotDrawn } from "../../../preview/src/content.tsx";
import { connect } from "../lib/app.ts";

connect({ href, go });

/**
 * The example application in this style. No page of it is drawn yet: at each address `NotDrawn` shows the
 * questions, the data, the words and the tests of that page. Draw the frame around it first, then put your
 * pages in its place, one address after the other. When none is left, take the import out.
 */
export function App() {
  const { path } = useAddress();
  // The browser's own Back and Forward. A style that shows a step as a movement puts it around `change()`.
  useEffect(() => onHistory((change) => change()), []);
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
