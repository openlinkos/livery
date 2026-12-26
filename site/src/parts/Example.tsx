import { Button, CodeBlock } from "@openlinkos/livery";
import { type MouseEvent, type ReactNode, useState } from "react";
import { isPage } from "../routes.ts";
import { copy, useWords } from "../words.ts";
import "./example.css";

const words = copy({ show: "Code", hide: "Hide code" }, { show: "代码", hide: "收起代码" });

/** A link in an example leads to a page of a product that is not there. */
function stay(event: MouseEvent<HTMLElement>): void {
  const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
  if (!link || link.target === "_blank") return;
  if (link.origin === location.origin && isPage(link.pathname)) return;
  event.preventDefault();
  event.stopPropagation();
}

/** Where something of Livery is at work, in the style that the page wears. */
export const Stage = ({ children }: { readonly children: ReactNode }) => (
  <div className="stage" onClickCapture={stay}>
    {children}
  </div>
);

interface ExampleProps {
  readonly id?: string;
  readonly title: string;
  readonly about?: ReactNode;
  /** What one can do with it, beside its title. */
  readonly action?: ReactNode;
  /** Fetches its code, when somebody wants to see it. */
  readonly code?: () => Promise<string>;
  /** Without the frame, for something that has one of its own. */
  readonly bare?: boolean;
  readonly children: ReactNode;
}

/** Something of Livery at work on a page of the site, with a title and its code. */
export function Example({ id, title, about, action, code, bare, children }: ExampleProps) {
  const { show, hide } = useWords(words);
  const [text, setText] = useState<string>();
  const [open, setOpen] = useState(false);
  const press = async () => {
    if (!open && code) setText(await code());
    setOpen(!open);
  };
  return (
    <section className="example" id={id} aria-label={title}>
      <div className="example-head">
        <div>
          <h3>{title}</h3>
          {about && <p>{about}</p>}
        </div>
        {action}
        {code && (
          <Button emphasis="quiet" onPress={press}>
            {open ? hide : show}
          </Button>
        )}
      </div>
      {bare ? children : <Stage>{children}</Stage>}
      {open && text !== undefined && <CodeBlock code={text} />}
    </section>
  );
}
