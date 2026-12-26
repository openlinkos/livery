import "@openlinkos/livery/base.css";
import { checkScreens } from "../dist/checks.js";
import { consolePages } from "../dist/console/index.js";

checkScreens(consolePages, "accessibility", { mode: "light" });
