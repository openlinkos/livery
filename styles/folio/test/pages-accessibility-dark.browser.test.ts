import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-folio/style.css";
import { pageSets } from "@openlinkos/livery-pages";
import { checkScreens } from "@openlinkos/livery-pages/checks";
import { style } from "@openlinkos/livery-style-folio";

for (const set of pageSets) checkScreens(set, "accessibility", { style, mode: "dark" });
