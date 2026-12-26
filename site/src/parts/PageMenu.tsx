import { IconButton, Menu } from "@openlinkos/livery";
import { useLooks } from "../looks.ts";
import { copy, useWords } from "../words.ts";

const words = copy(
  {
    view: "View as Markdown",
    ask: (name: string) => `Ask ${name} about it`,
    prompt: (address: string) => `Read ${address} and answer my questions about it.`,
  },
  {
    view: "查看 Markdown",
    ask: (name: string) => `用 ${name} 提问`,
    prompt: (address: string) => `读一下 ${address}，然后回答我关于它的问题。`,
  },
);

/** Those who can be asked by an address that has the question in it. */
const assistants = [
  ["Claude", "https://claude.ai/new?q="],
  ["ChatGPT", "https://chatgpt.com/?q="],
] as const;

interface PageMenuProps {
  readonly label: string;
  /** The page as text. */
  readonly file: string;
}

/** What else one can do with the text of a page. It comes when it is opened for the first time. */
export default function PageMenu({ label, file }: PageMenuProps) {
  const say = useWords(words);
  const { path } = useLooks().place;
  const question = encodeURIComponent(
    say.prompt(`https://livery.openlinkos.com${path === "/" ? "/index" : path}.md`),
  );
  return (
    <Menu
      defaultOpen
      trigger={<IconButton icon="more" label={label} />}
      items={[
        { id: "view", label: say.view, icon: "document", href: file },
        ...assistants.map(([name, address]) => ({
          id: name,
          label: say.ask(name),
          icon: "agent" as const,
          href: address + question,
        })),
      ]}
    />
  );
}
