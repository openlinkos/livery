import { getLocalTimeZone } from "@internationalized/date";
import { useLivery } from "./provider.tsx";

/** The time zone in which moments are shown and days begin: that of the provider or the browser. */
export const useTimeZone = (): string => useLivery().timeZone ?? getLocalTimeZone();
