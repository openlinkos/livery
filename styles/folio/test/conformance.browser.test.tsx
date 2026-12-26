import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-folio/style.css";
import { functions, implementation, LiveryProvider } from "@openlinkos/livery";
import { runConformance } from "@openlinkos/livery-conformance";
import { style } from "@openlinkos/livery-style-folio";
import manifest from "@openlinkos/livery-style-folio/manifest.json" with { type: "json" };

runConformance({
  name: "folio",
  components: implementation,
  functions,
  wrapper: ({ children, terminal }) => (
    <LiveryProvider style={style} terminal={terminal}>
      {children}
    </LiveryProvider>
  ),
  manifest,
});
