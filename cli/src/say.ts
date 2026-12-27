/** Something that the person or the agent who runs the command can put right. It ends the command with 2. */
export class UserError extends Error {}

/** One or many: `count(2, "file")` is "2 files". */
export const count = (number: number, one: string, many = `${one}s`) =>
  `${number.toLocaleString("en")} ${number === 1 ? one : many}`;

export const list = (words: string[], last = "and") =>
  words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} ${last} ${words.at(-1)}`;

/** As much of a text as there is room for. */
export const short = (text: string, most = 60) =>
  text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text;
