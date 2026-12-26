import type { Attributes } from "@openlinkos/livery-spec/runtime";
import { createContext, type ReactNode, useContext } from "react";

/** The title of the page is the only heading of level 1, so what is on the page begins at 2. */
export const HeadingLevel = createContext(2);

export const Untitled = createContext(false);

/** Goes around the content of a page that has no head. What says there is nothing gives it its title. */
export function OwnTitle({ children }: { readonly children: ReactNode }) {
  return <Untitled value={true}>{children}</Untitled>;
}

/** Whether the title of an `EmptyState` is that of the whole page. */
export const useIsTitle = () => useContext(Untitled);

/** Whether a title belongs to something that has one itself: a section in a section, in a card, in a dialog. */
export const useIsNested = () => useContext(HeadingLevel) > 2;

/** A heading, one level below the one it stands under. */
export function Heading({
  attributes,
  id,
  children,
}: {
  readonly attributes: Attributes;
  readonly id?: string;
  readonly children: ReactNode;
}) {
  const Tag = `h${useContext(HeadingLevel)}` as "h2";
  return (
    <Tag {...attributes} id={id}>
      {children}
    </Tag>
  );
}

/** Goes around what stands under a heading. */
export function UnderHeading({ children }: { readonly children: ReactNode }) {
  // HTML has no level below 6.
  const level = Math.min(useContext(HeadingLevel) + 1, 6);
  return (
    <Untitled value={false}>
      <HeadingLevel value={level}>{children}</HeadingLevel>
    </Untitled>
  );
}
