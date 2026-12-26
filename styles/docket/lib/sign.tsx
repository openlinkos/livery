import type { Icon } from "@phosphor-icons/react";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { forwardRef } from "react";

/**
 * Signs are solid. A few of them, which are lines by nature, lose their shape when they are filled, and are
 * drawn with heavy lines in place of that.
 */
const heavy = (Sign: Icon): Icon =>
  forwardRef((props, ref) => <Sign {...props} ref={ref} weight="bold" />);

export const CloseSign = heavy(XIcon);
export const SearchSign = heavy(MagnifyingGlassIcon);
