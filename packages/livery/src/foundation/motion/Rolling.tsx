import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { whenDone } from "./running.ts";
import { motionNow } from "./setting.ts";

interface Figure {
  readonly value: number;
  readonly text: string;
}

/** A number in a text, with what stands between its digits. */
const numbers = /\p{Nd}+(?:[.,\u066b\u066c'’\u00a0\u202f ]\p{Nd}+)*/gu;
const digit = /^\p{Nd}$/u;

/** From 0 to 9, whatever script it is written in. */
function digitOf(sign: string): number {
  const code = sign.codePointAt(0) ?? 0;
  let zero = code;
  while (code - zero < 9 && digit.test(String.fromCodePoint(zero - 1))) zero--;
  return code - zero;
}

/** A text as what stands between its numbers, and the numbers: `["", "12", " of ", "40", ""]`. */
function piecesOf(text: string): string[] {
  const pieces: string[] = [];
  let end = 0;
  for (const match of text.matchAll(numbers)) {
    pieces.push(text.slice(end, match.index), match[0]);
    end = match.index + match[0].length;
  }
  return [...pieces, text.slice(end)];
}

/**
 * A figure that becomes another one digit by digit. While nothing changes it is only its text. When
 * it changes, the text is the new one from the first moment, for a screen reader and for whoever
 * copies it. It gives the room, and the digits are drawn over it until they stand still.
 */
export function Rolling({ value, text }: Figure) {
  const [shown, setShown] = useState<Figure>({ value, text });
  const [before, setBefore] = useState<Figure>();
  if (shown.text !== text || shown.value !== value) {
    setShown({ value, text });
    if (shown.text !== text && motionNow() === "full") setBefore(shown);
  }
  if (!before || before.text === text) return text;
  const old = piecesOf(before.text);
  const now = piecesOf(text);
  // Another number of numbers is another sentence.
  if (old.length !== now.length) return text;
  const way = value < before.value ? "down" : "up";
  const end = () => setBefore((current) => (current === before ? undefined : current));
  return now.map((piece, index) => {
    const from = old[index] ?? "";
    if (index % 2 === 0 || piece === from) return piece;
    // biome-ignore lint/suspicious/noArrayIndexKey: a number is its place in the sentence
    return <Digits key={`${index} ${text}`} from={from} to={piece} way={way} onEnd={end} />;
  });
}

interface DigitsProps {
  readonly from: string;
  readonly to: string;
  readonly way: "up" | "down";
  readonly onEnd: () => void;
}

function Digits({ from, to, way, onEnd }: DigitsProps) {
  const root = useRef<HTMLSpanElement>(null);
  const end = useRef(onEnd);
  useLayoutEffect(() => {
    end.current = onEnd;
  });
  useLayoutEffect(() => {
    let isThere = true;
    // Without a movement this is the end of it already, before anything was drawn.
    whenDone(
      () => (isThere ? root.current : null),
      () => isThere && end.current(),
    );
    return () => {
      isThere = false;
    };
  }, []);

  // Digits of the same rank stand under each other, so they are counted from the end.
  const old = [...from].reverse();
  let rank = 0;
  const signs = [...to].reverse().map((sign, index) => {
    const was = old[index];
    const isDigit = digit.test(sign);
    const place = rank;
    if (isDigit) rank++;
    // biome-ignore lint/suspicious/noArrayIndexKey: a digit is its rank
    if (!isDigit || sign === was) return <span key={index} data-sign={sign} />;
    const before = was !== undefined && digit.test(was) ? was : undefined;
    const variables = {
      "--livery-index": place,
      "--livery-from": before === undefined ? 0 : digitOf(before),
      "--livery-to": digitOf(sign),
    } as CSSProperties;
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: a digit is its rank
      <span key={index} data-digit="" style={variables}>
        {before !== undefined && <span data-face="old" data-sign={before} />}
        <span data-face="new" data-sign={sign} />
      </span>
    );
  });
  return (
    <span ref={root} data-rolling={way}>
      <span data-figure="">{to}</span>
      <span data-digits="" aria-hidden="true">
        {signs.reverse()}
      </span>
    </span>
  );
}
