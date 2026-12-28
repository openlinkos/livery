/** A number as people write it: its digits, and what stands between them. */
const number = /\d(?:[\d.,\u00a0\u202f]*\d)?/;

/** A phrase whose first number is written stronger than the words before and after it. */
export function Phrase({ children }: { children: string }) {
  const [amount] = number.exec(children) ?? [];
  if (!amount) return <span>{children}</span>;
  const at = children.indexOf(amount);
  const [before, after] = [children.slice(0, at), children.slice(at + amount.length)];
  return (
    <>
      {before && <span>{before}</span>}
      <b>{amount}</b>
      {after && <span>{after}</span>}
    </>
  );
}
