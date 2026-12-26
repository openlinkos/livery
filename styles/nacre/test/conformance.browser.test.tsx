import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-nacre/style.css";
import { functions, implementation, LiveryProvider } from "@openlinkos/livery";
import { runConformance } from "@openlinkos/livery-conformance";
import { style } from "@openlinkos/livery-style-nacre";
import manifest from "@openlinkos/livery-style-nacre/manifest.json" with { type: "json" };

runConformance({
  name: "nacre",
  components: implementation,
  functions,
  wrapper: ({ children, terminal }) => (
    <LiveryProvider style={style} terminal={terminal}>
      {children}
    </LiveryProvider>
  ),
  manifest,
});
