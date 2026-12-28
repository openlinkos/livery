import { language } from "@openlinkos/livery-example";
import { enUS } from "react-day-picker/locale/en-US";
import { zhCN } from "react-day-picker/locale/zh-CN";

/** The words of the calendar in the language of the application. */
export const calendar = { en: enUS, zh: zhCN }[language];
