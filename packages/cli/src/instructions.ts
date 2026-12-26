// What a coding agent has to know to write pages in this project, as a section of its AGENTS.md. It
// does not name the style: that stands in one file, and a switch changes no other.

const begin = "<!-- livery:begin -->";
const end = "<!-- livery:end -->";

export interface Told {
  /** How the command is called here: `npx livery`. */
  readonly command: string;
  /** The file that names the style. */
  readonly appearance: string;
  /** The folder of the pages. */
  readonly folder: string;
}

export const instructions = ({ command, appearance, folder }: Told): string => `${begin}
## Pages

Pages are written with [Livery](https://livery.openlinkos.com). The code says what a thing is, and the
style decides how it looks. Only \`${appearance}\` names the style.

1. Ask which component is for a thing before you write it: \`${command} find <what it is for>\`, such as
   \`${command} find delete a machine\`. The answer has the props, an example and what not to do.
   \`${command} find Table\` answers for one component, \`${command} find Table.rowDetail\` for one prop.
2. Everything that a person sees is a component of \`@openlinkos/livery\`. No \`<div>\`, no \`<button>\`, no
   \`className\`, no \`style\`, no CSS, no colours and no pixels.
3. A page begins with \`PageHeader\`. \`Stack\`, \`Inline\`, \`Grid\`, \`Section\` and \`Card\` say what belongs
   together, and the distances follow from that.
4. Give what is loaded all of its states: \`busy\`, \`empty\`, \`error\`, \`stale\`.
5. Choose \`intent\` and \`emphasis\` by what something means, not by the colour that it gets.
6. When no component fits, say so to whoever asked. Do not build a look in a page.
7. When you are done, \`${command} check <file>\` has to find nothing in the files that you wrote or
   moved, and \`${command} shot\` has to find nothing cut off. \`${command} check ${folder} --fix\` replaces
   what is certain.

Old CSS is in the layer \`livery.legacy\` until its page has been moved. Write no new rules there.
${end}
`;

/** The file with the section in it. Everything else in it stays as it is. */
export function withInstructions(before: string | undefined, section: string): string {
  if (before === undefined || before.trim() === "") return section;
  const [start, stop] = [before.indexOf(begin), before.indexOf(end)];
  if (start >= 0 && stop > start) {
    return before.slice(0, start) + section.trimEnd() + before.slice(stop + end.length);
  }
  return `${before.trimEnd()}\n\n${section}`;
}
