export interface Still {
  light: string;
  dark: string;
  width: number;
  height: number;
}

/** The widths at which a card shows its picture. */
const sizes = "(max-width: 1000px) 92vw, 592px";

/**
 * A screen as a picture, for the width of the window and the mode of the system. With `half` it is one on a card, and
 * the browser takes the smaller one when that is enough.
 */
export function StillPicture({
  desktop,
  half,
  phone,
  first = false,
}: {
  desktop: Still;
  half?: Still;
  phone?: Still;
  /** It stands on the first screen of the page, and is loaded before what comes later. */
  first?: boolean;
}) {
  const of = (mode: "light" | "dark") =>
    half ? `${half[mode]} ${half.width}w, ${desktop[mode]} ${desktop.width}w` : desktop[mode];
  const wide = half && { sizes };
  return (
    <picture>
      {phone && (
        <>
          <source
            media="(max-width: 760px) and (prefers-color-scheme: dark)"
            srcSet={phone.dark}
            width={phone.width}
            height={phone.height}
          />
          <source
            media="(max-width: 760px)"
            srcSet={phone.light}
            width={phone.width}
            height={phone.height}
          />
        </>
      )}
      <source media="(prefers-color-scheme: dark)" srcSet={of("dark")} {...wide} />
      <img
        src={desktop.light}
        {...(half && { srcSet: of("light"), sizes })}
        width={desktop.width}
        height={desktop.height}
        alt=""
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : undefined}
      />
    </picture>
  );
}
