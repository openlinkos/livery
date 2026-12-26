import { Terminal } from "@openlinkos/livery";

// Only for the type checker. The function returns nothing, as in the documents: TypeScript 5 calls that
// `void` and not `undefined`.
export const live = (
  <Terminal
    label="Console of db-primary"
    output={(write) => {
      write("[ 0.000000] Booting\r\n");
    }}
    readOnly
  />
);
