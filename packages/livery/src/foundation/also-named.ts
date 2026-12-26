import { createContext } from "react";

/**
 * The id of an element whose words belong to the name of the control inside: “Select” and then the
 * name of the row that is selected. `Checkbox` picks it up.
 */
export const AlsoNamedBy = createContext<string | undefined>(undefined);
