import { type dialog, type drawer, partAttributes } from "@openlinkos/livery-spec/runtime";
import {
  type ComponentType,
  type ReactElement,
  type ReactNode,
  type Ref,
  useId,
  useRef,
} from "react";
import { IconButton } from "../components/icon-button/IconButton.tsx";
import {
  Apart,
  firstField,
  keepInside,
  NoteForm,
  SubmitContext,
  UnderHeading,
  useArrange,
  useBothRefs,
  useFormInside,
  useMessages,
  useOverflowing,
} from "../foundation/index.ts";
import { AskToDiscard } from "./ask-to-discard.tsx";
import { useAnswer, useEntered } from "./entered.ts";
import { Hold } from "./hold.tsx";
import type { useSheet } from "./sheet.ts";

type Definition = typeof dialog | typeof drawer;

/** What the surface of a dialog or drawer needs. */
export function useSheetRoot(ref: Ref<HTMLDivElement> | undefined) {
  const root = useRef<HTMLDivElement>(null);
  return {
    root,
    attributes: {
      ...keepInside,
      ref: useBothRefs(root, ref),
      // By touch, a field would bring up the keyboard, which covers what there is to read.
      initialFocus: (by: string) =>
        (by !== "touch" && root.current && firstField(root.current)) || root.current,
    },
  };
}

interface SheetContentProps {
  readonly definition: Definition;
  readonly sheet: ReturnType<typeof useSheet>;
  /** The parts of Base UI that name and describe the surface. */
  readonly Title: ComponentType<{ id: string; children: ReactNode; "aria-live"?: "polite" }>;
  readonly Description: ComponentType<{ render: ReactElement; children: ReactNode }>;
  /** Other content can come while it is open, and is then announced by its title. */
  readonly changes?: boolean;
  readonly title: string;
  readonly description: ReactNode;
  readonly children: ReactNode;
  readonly actions: ReactNode;
}

/** What a dialog and a drawer hold, and the question before they close. */
export function SheetContent(props: SheetContentProps) {
  const { definition, sheet, Title, Description, changes } = props;
  const { title, description, children, actions } = props;
  const message = useMessages(definition);
  const arrange = useArrange(definition);
  const [watchHeight, overflowing] = useOverflowing("block");
  const content = useRef<HTMLDivElement>(null);
  const contentRef = useBothRefs(content, watchHeight);
  const [form, noteForm] = useFormInside(content);
  const { listeners, entered } = useEntered(content);
  useAnswer(sheet.entered, entered);
  const titleId = useId();
  return (
    <Apart>
      <Hold still={!sheet.shown}>
        {arrange("root", {
          title: (
            <Title
              {...partAttributes(definition, "title")}
              id={titleId}
              {...(changes && { "aria-live": "polite" })}
            >
              {title}
            </Title>
          ),
          close: (
            <div {...partAttributes(definition, "close")}>
              <IconButton
                icon="close"
                label={message("close")}
                onPress={() => sheet.request(false)}
              />
            </div>
          ),
          description: description && (
            <Description {...partAttributes(definition, "description")} render={<div />}>
              {description}
            </Description>
          ),
          content: children && (
            // biome-ignore lint/a11y/useAriaPropsSupportedByRole: it has both or none
            <div
              {...partAttributes(definition, "content", { overflowing })}
              ref={contentRef}
              {...listeners}
              role={overflowing ? "region" : undefined}
              aria-labelledby={overflowing ? titleId : undefined}
              tabIndex={overflowing ? 0 : undefined}
            >
              <NoteForm value={noteForm}>
                <UnderHeading>{children}</UnderHeading>
              </NoteForm>
            </div>
          ),
          actions: actions && (
            <div {...partAttributes(definition, "actions")}>
              <SubmitContext value={form}>{actions}</SubmitContext>
            </div>
          ),
        })}
      </Hold>
      <AskToDiscard sheet={sheet} />
    </Apart>
  );
}
