import { type Move, move } from "./move";

/**
 * How Ledger goes from one address to another. The project connects its router here once, with
 * `connect`, and everything in Ledger that is a link then uses it.
 */
interface Connection {
  /** The address that a link carries for a place in the application. */
  href: (to: string) => string;
  /** Changes the address. The page has to be drawn anew before this returns, or soon after. */
  go: (to: string) => void;
  /** The place shown now, with its query. */
  current: () => string;
  /** The pages in the order of the frame, one list for each function. They say from which side a page comes. */
  order: string[][];
}

let connection: Connection = {
  href: (to) => to,
  go: (to) => window.location.assign(to),
  current: () => window.location.pathname,
  order: [],
};

export function connect(next: Connection) {
  connection = next;
}

export const hrefOf = (to: string) => connection.href(to);

const pathOf = (address: string) => address.split("?")[0] ?? "/";

function placeOf(path: string) {
  let found = { index: -1, group: -1, own: "" };
  let index = 0;
  connection.order.forEach((group, number) => {
    for (const page of group) {
      const inside = path === page || (page !== "/" && path.startsWith(`${page}/`));
      if (inside && page.length > found.own.length) found = { index, group: number, own: page };
      index += 1;
    }
  });
  return found;
}

/** What kind of step it is from one place to another. */
export function stepBetween(from: string, to: string): Move {
  const before = placeOf(pathOf(from));
  const after = placeOf(pathOf(to));
  if (before.index !== after.index || before.index < 0) {
    return {
      kind: "page",
      way: after.index < before.index ? -1 : 1,
      down: before.group === after.group,
    };
  }
  if (pathOf(from) === pathOf(to)) return { kind: "none" };
  // A form over an object has its address under that of the object, which stays
  // where it is.
  if (before.own !== pathOf(from) && after.own !== pathOf(to)) {
    const [short, long] = [pathOf(from), pathOf(to)].sort(
      (one, other) => one.length - other.length,
    );
    if (long?.startsWith(`${short}/`)) return { kind: "none" };
  }
  if (before.own === pathOf(from)) return { kind: "open" };
  if (after.own === pathOf(to)) return { kind: "close" };
  return { kind: "swap" };
}

export function navigate(to: string) {
  const from = connection.current();
  if (from === to) return;
  move(stepBetween(from, to), () => connection.go(to));
}
