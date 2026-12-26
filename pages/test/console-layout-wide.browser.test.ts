import "@openlinkos/livery/base.css";
import { checkScreens, widths } from "../dist/checks.js";
import { consolePages } from "../dist/console/index.js";

const width = widths.wide;
for (const locale of consolePages.manifest.locales) {
  checkScreens(consolePages, "layout", { width, locale });
}
