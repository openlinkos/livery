/** A sentence in which code stands between backticks. An option is not broken at its hyphens. */
export const Said = ({ children }: { readonly children: string }) =>
  children.split("`").map((text, at) =>
    at % 2 === 0 ? (
      text
    ) : (
      <code key={at} className="said">
        {text}
      </code>
    ),
  );
