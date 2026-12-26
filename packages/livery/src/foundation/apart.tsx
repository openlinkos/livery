import type { ReactNode, SyntheticEvent } from "react";
import { InAreas } from "./areas.ts";
import { FieldContext } from "./field-context.ts";
import { FormContext, NoteForm, SubmitContext } from "./form-context.ts";
import { HeadingLevel, Untitled } from "./heading.tsx";
import { InTable } from "./in-table.ts";
import { NoTrigger } from "./trigger.tsx";

/**
 * Goes around the content of everything that opens above the page. In React it stands in what opened
 * it, but it has nothing to do with the field, the form, the button, the headings, the table and the
 * areas there.
 */
export function Apart({ children }: { readonly children: ReactNode }) {
  return (
    <FieldContext value={undefined}>
      <FormContext value={undefined}>
        <NoteForm value={undefined}>
          <SubmitContext value={undefined}>
            <Untitled value={false}>
              <HeadingLevel value={2}>
                <InTable value={false}>
                  <InAreas value={undefined}>
                    <NoTrigger>{children}</NoTrigger>
                  </InAreas>
                </InTable>
              </HeadingLevel>
            </Untitled>
          </SubmitContext>
        </NoteForm>
      </FormContext>
    </FieldContext>
  );
}

/**
 * For the root of the same content. React hands events on to the component that rendered it,
 * although it stands elsewhere in the document. A form or a row there must not take them for its own.
 */
export const keepInside = {
  onClick: (event: SyntheticEvent) => event.stopPropagation(),
  onSubmit: (event: SyntheticEvent) => event.stopPropagation(),
};
