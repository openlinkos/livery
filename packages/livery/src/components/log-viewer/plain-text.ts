// What a program sends to a terminal to change colours, move the cursor or set the title.
const codes = new RegExp(
  [
    "\u001B\\][^\u0007\u001B]*(?:\u0007|\u001B\\\\)?",
    "[\u001B\u009B][[()#;?]*(?:\\d{1,4}(?:[;:]\\d{0,4})*)?[\\dA-PR-TZcf-nq-uy=><~]",
    "[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]",
  ].join("|"),
  "g",
);

const known = new WeakMap<object, string>();

/** The words of a line that a program wrote for a terminal, as one would read them there. */
export function plainText(line: { readonly text: string }): string {
  const kept = known.get(line);
  if (kept !== undefined) return kept;
  const text = line.text
    .replace(codes, "")
    // A progress bar writes over itself: only its last state is there to see.
    .replace(/[^\n]*\r(?!\n|$)/g, "")
    .replace(/\r/g, "");
  known.set(line, text);
  return text;
}
