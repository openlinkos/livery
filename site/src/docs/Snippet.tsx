import { Button, CodeBlock } from "@openlinkos/livery";
import {
  type ComponentType,
  cloneElement,
  createElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useState,
} from "react";
import { Stage } from "../parts/Example.tsx";
import { given } from "./given.tsx";

type Module = Readonly<Record<string, unknown>>;

// Written by scripts/generate.ts from the documents, with the imports that the text leaves out.
const files = import.meta.glob<Module>("../../../packages/livery/test/docs.generated/*.tsx");

/** What stands for a whole window, or needs a project around it. Its code is there to be read. */
const onlyCode = /^(app-shell-\d|terminal-6|toasts-1|style-package-1)$/;

/** The examples of a document, by name: `button-1`, `button-2`. */
export async function snippetsOf(id: string): Promise<Readonly<Record<string, Module>>> {
  const own = Object.entries(files).flatMap(([file, load]) => {
    const [, name = "", of] = /\/(([\w-]+)-\d+)\.tsx$/.exec(file) ?? [];
    return of === id && !onlyCode.test(name) ? [[name, load] as const] : [];
  });
  return Object.fromEntries(
    await Promise.all(own.map(async ([name, load]) => [name, await load()] as const)),
  );
}

const isComponent = (value: unknown): value is ComponentType<Readonly<Record<string, unknown>>> =>
  typeof value === "function";

type Opening = ReactElement<{
  readonly title: string;
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly actions?: ReactNode;
}>;

/** Something that is open in the example would open over the page before anybody has asked for it. */
function Closed({ children }: { readonly children: Opening }) {
  const [open, onOpenChange] = useState(false);
  const { title, actions } = children.props;
  return (
    <>
      <Button onPress={() => onOpenChange(true)}>{title}</Button>
      {cloneElement(children, {
        open,
        onOpenChange,
        actions: isValidElement<{ onPress: () => void }>(actions)
          ? cloneElement(actions, { onPress: () => onOpenChange(false) })
          : actions,
      })}
    </>
  );
}

function shown(name: string, module: Module): ReactNode {
  const Show = Object.values(module).find(isComponent);
  if (!Show) {
    const { children } = (module.example as ReactElement<{ children?: ReactNode }>).props;
    const isOpen = isValidElement<Opening["props"]>(children) && children.props.open === true;
    return isOpen ? <Closed>{children}</Closed> : (module.example as ReactNode);
  }
  const Given = given[name];
  return Given ? createElement(Given, { Show }) : <Show />;
}

interface SnippetProps {
  readonly name: string;
  readonly module: Module | undefined;
  readonly code: string;
}

/** An example of a document: what it shows, and below it the same as one writes it. */
export const Snippet = ({ name, module, code }: SnippetProps) => (
  <div className="example">
    {module && (
      <Stage>
        <div className="snippet">{shown(name, module)}</div>
      </Stage>
    )}
    <CodeBlock code={code} />
  </div>
);
