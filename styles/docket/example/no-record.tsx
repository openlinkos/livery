import { text } from "@openlinkos/livery-example";
import { MapPinLineIcon } from "@phosphor-icons/react";
import { Missing } from "../recipes/states";

/** In place of a matter that was removed, or that never was at this address. */
export const NoRecord = ({ page }: { page: string }) => (
  <Missing
    icon={MapPinLineIcon}
    title={text.missing.record}
    back={{ to: page, label: text.missing.back }}
  >
    {text.missing.recordWhat}
  </Missing>
);
