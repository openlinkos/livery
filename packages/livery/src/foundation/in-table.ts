import { createContext } from "react";

/**
 * Whether something stands in a row of a table. What is the same in every row, such as the ends of
 * a scale, is said once by the head of the column and not again.
 */
export const InTable = createContext(false);
