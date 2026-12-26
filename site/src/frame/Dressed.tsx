import { LiveryProvider, type LiveryProviderProps } from "@openlinkos/livery";
import { useLooks } from "../looks.ts";

type DressedProps = Pick<
  LiveryProviderProps,
  "children" | "navigate" | "now" | "timeZone" | "style"
>;

/** Livery as the person has chosen it. Without a style it has the icons of the base. */
export function Dressed({ children, style, ...given }: DressedProps) {
  const { place, worn } = useLooks();
  return (
    <LiveryProvider
      {...given}
      style={style}
      mode={worn.mode === "auto" ? "system" : worn.mode}
      density={worn.density}
      locale={place.view.language}
      direction={worn.direction}
      motion={worn.motion}
    >
      {children}
    </LiveryProvider>
  );
}
