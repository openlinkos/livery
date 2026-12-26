import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-nacre/style.css";
import { pageSets } from "@openlinkos/livery-pages";
import { checkScreens, widths } from "@openlinkos/livery-pages/checks";
import { style } from "@openlinkos/livery-style-nacre";

for (const set of pageSets)
  checkScreens(set, "layout", { style, width: widths.narrow, direction: "rtl" });
