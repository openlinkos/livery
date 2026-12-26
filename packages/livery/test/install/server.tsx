import { renderToString } from "react-dom/server";
import { looks } from "./looks.ts";
import { page } from "./page.tsx";

process.stdout.write(renderToString(page(looks[process.argv[2] ?? ""])));
