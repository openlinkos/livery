/** Something that the person or the agent who runs the command can put right. It ends the command with 2. */
export class UserError extends Error {}

/** One or many: `count(2, "file")` is "2 files". */
export const count = (number: number, one: string, many = `${one}s`) =>
  `${number.toLocaleString("en")} ${number === 1 ? one : many}`;

export const list = (words: string[], last = "and") =>
  words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} ${last} ${words.at(-1)}`;

/** Some of these, and how many more there are. */
export const someOf = (all: string[], most = 8) =>
  all.length > most ? `${all.slice(0, most).join(", ")} and ${all.length - most} more` : list(all);

/** As much of a text as there is room for. */
export const short = (text: string, most = 60) =>
  text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text;

/** Letters, digits and what belongs to a number. */
const isPart = (one: string | undefined) => one !== undefined && /[\p{L}\p{N}]/u.test(one);

/** How often a text holds these words, and not only a part of a longer one: "120" is not in "1200". */
export function timesIn(text: string, words: string): number {
  let times = 0;
  for (let at = text.indexOf(words); at >= 0; at = text.indexOf(words, at + words.length)) {
    const [before, after] = [text[at - 1], text[at + words.length]];
    // A long value was cut off when it was written down.
    const isCut = words.length >= 40;
    if (
      !(isPart(before) && isPart(words[0])) &&
      (isCut || !(isPart(after) && isPart(words.at(-1))))
    )
      times++;
  }
  return times;
}

/** "2 min 10 s" */
export const lasting = (ms: number) => {
  const seconds = Math.round(ms / 1000);
  return seconds < 90 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
};
