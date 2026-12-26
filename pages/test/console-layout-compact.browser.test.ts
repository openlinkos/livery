import "@openlinkos/livery/base.css";
import { checkScreens, widths } from "../dist/checks.js";
import { consolePages } from "../dist/console/index.js";

checkScreens(consolePages, "layout", { density: "compact", direction: "rtl" });
checkScreens(consolePages, "layout", {
  width: widths.narrow,
  density: "compact",
  direction: "rtl",
});
