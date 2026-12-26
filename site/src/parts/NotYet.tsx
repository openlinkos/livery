import { copy, useWords } from "../words.ts";

const words = copy(
  { text: "Not on npm yet. This is the command as it will be after the first release." },
  { text: "还没有发布到 npm。首次发布之后，命令就是这样。" },
);

/** Stands under every command that needs a package of ours, until there is one. */
export const NotYet = () => <p className="not-yet">{useWords(words).text}</p>;
