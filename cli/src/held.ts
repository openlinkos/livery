import type { BrowserContext, Request } from "playwright";
import type { FirstAnswer, Given } from "./firsts.ts";
import { door, inPage, inWorker } from "./inside.ts";
import { paths } from "./project.ts";
import { count, list } from "./say.ts";

/** What was kept from the server while a command looked at an application, such as "POST /api/orders". */
export interface Held {
  /** A page sent it by itself while it was opened. */
  opening: string[];
  /** It came after that: from a press, a key or a clock of the page. */
  after: string[];
}

export const nothingHeld = (): Held => ({ opening: [], after: [] });
export const together = (all: Held[]): Held => {
  const sorted = (of: keyof Held) => [...new Set(all.flatMap((one) => one[of]))].sort();
  const opening = sorted("opening");
  return { opening, after: sorted("after").filter((one) => !opening.includes(one)) };
};

export interface GuardWishes {
  /** Requests that only read although they are none with GET, as the project names them. */
  reads?: string[] | undefined;
  /** Requests with GET that change something all the same, as the project names them. */
  writes?: string[] | undefined;
  /** Everything is let through, because somebody has said so: for signing in, and for flows with data for trying. */
  send?: boolean | undefined;
  /** What was held back is written down here as well. */
  held?: Held | undefined;
  /** Answers that the server has given before. Where everything is let through, the server answers itself. */
  given?: Given | undefined;
}

export interface Guard {
  /** What was held back in this window. */
  held: string[];
  /** Calls this with every request and message that would change something, held back or not. */
  listen: (hears: (said: string) => void) => void;
  /** Whether it was this request that was held back, and so has failed for no fault of the application. */
  isHeld: (request: Request) => boolean;
  /** The page stands. What is sent from now on comes from somebody who uses it. */
  stands: () => void;
}

/** The same path for every object of a kind. */
export const withoutIds = (path: string) =>
  path
    .split("/")
    .map((part) =>
      /\d/.test(part) && part.length > 2 ? ":one" : /^\d+$/.test(part) ? ":one" : part,
    )
    .join("/");

/** What a request carries, by its names, so that two interfaces can be compared. */
function carried(body: string | null): string {
  if (!body) return "";
  try {
    const value = JSON.parse(body) as unknown;
    const names = typeof value === "object" && value !== null ? Object.keys(value).sort() : [];
    return names.length > 0 ? ` with ${names.join(", ")}` : "";
  } catch {
    const form = [...body.matchAll(/name="([^"]+)"/g)].map((one) => one[1] ?? "");
    const names = form.length > 0 ? form : [...new URLSearchParams(body).keys()];
    return names.length > 0 && names.every((one) => /^[\w.[\]-]+$/.test(one))
      ? ` with ${[...new Set(names)].sort().join(", ")}`
      : "";
  }
}

const isMutation = (body: string | null) => /\bmutation\b/.test(body ?? "");

/** GraphQL asks with a POST, and says in its text whether it only reads. */
function isQuery(body: string | null): boolean {
  if (isMutation(body)) return false;
  try {
    const all = [JSON.parse(body ?? "") as unknown].flat() as { query?: unknown }[];
    return (
      all.length > 0 &&
      all.every(
        ({ query }) =>
          typeof query === "string" &&
          /^\s*(#.*\n\s*)*((query|subscription|fragment)\b[^{]*)?\{[\s\S]*\}\s*$/.test(query),
      )
    );
  } catch {
    return false;
  }
}

/** Whether a name of `reads` or `writes` means this: "POST /api/search", "POST /api/orders/:one/preview" or "POST /rpc/*". */
const isNamed = (names: string[], method: string, path: string) =>
  names.some((one) => {
    const [wanted = "", at = ""] = one.trim().split(/\s+/);
    if (wanted.toLowerCase() !== method.toLowerCase()) return false;
    const pattern = at
      .split(/(:one|\*$)/)
      .map((part) =>
        part === ":one"
          ? "[^/]+"
          : part === "*"
            ? ".*"
            : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      )
      .join("");
    return new RegExp(`^${pattern}$`).test(path);
  });

/**
 * How often one window is given the same answer in place of that of the server. An application that waits there for
 * news asks again as soon as it has an answer, and would never come to rest.
 */
const often = 20;

/** Sockets of a server for development, over which a page hears that a file has changed. */
const isOfTools = (url: string) => /webpack-hmr|sockjs-node|livereload|\/\?token=[\w-]+$/.test(url);

/**
 * Keeps everything from the server that would change something there, whoever in the window sends it: the page, a
 * form, a worker, another window that it opens. It is there before the first page is, and it is the only place that
 * lets a request through.
 */
export async function guard(
  context: BrowserContext,
  { reads = [], writes = [], send = false, held, given }: GuardWishes,
): Promise<Guard> {
  if (!send) given?.listen(context);
  const listeners: ((said: string) => void)[] = [];
  let isOpening = true;
  const own: string[] = [];
  const kept = new WeakSet<Request>();
  const times = new Map<FirstAnswer, number>();
  const add = (all: string[] | undefined, one: string) => {
    if (all && !all.includes(one)) all.push(one);
  };
  const hold = (what: string) => {
    add(own, what);
    add(isOpening ? held?.opening : held?.after, what);
  };
  const hear = (said: string) => {
    for (const one of listeners) one(said);
  };

  const isRead = (request: Request, path: string) => {
    const body = request.postData();
    return isQuery(body) || (isNamed(reads, request.method(), path) && !isMutation(body));
  };
  /** The scripts of workers. */
  const workers = new Set<string>();
  const first = `(${inWorker.toString()})(${JSON.stringify(door)});`;
  await context.route("**/*", async (route, request) => {
    const method = request.method();
    const url = new URL(request.url());
    const { pathname } = url;
    if (pathname === door) {
      const worker = url.searchParams.get("worker");
      const said = url.searchParams.get("said");
      if (worker) workers.add(worker);
      if (said) {
        const what = withoutIds(said);
        hear(what);
        hold(what);
      }
      return route.fulfill({ status: 204 }).catch(() => undefined);
    }
    const isWorker = workers.has(url.href) || request.headers()["service-worker"] === "script";
    if (isWorker && !send) {
      const answer = await route.fetch().catch(() => undefined);
      // On the same line, so that a fault in it is still said to be where it is.
      return (
        answer
          ? route.fulfill({
              response: answer,
              ...(answer.ok() && { body: first + (await answer.text()) }),
            })
          : route.abort()
      ).catch(() => undefined);
    }
    // By the rules of the web these change nothing, so an address can be opened. Only the project knows better.
    if (["GET", "HEAD", "OPTIONS"].includes(method) && !isNamed(writes, method, pathname)) {
      const first = send ? undefined : given?.find(request);
      const time = first ? (times.get(first) ?? 0) + 1 : 0;
      if (first) times.set(first, time);
      const work =
        first && time <= often
          ? route.fulfill({ status: 200, headers: first.headers, body: first.text })
          : route.continue();
      return work.catch(() => undefined);
    }
    const what = `${method} ${withoutIds(pathname)}`;
    hear(`${what}${carried(request.postData())}`);
    if (send || isRead(request, pathname)) return route.continue().catch(() => undefined);
    hold(what);
    kept.add(request);
    // After an answer without anything in it a page stays where it is. After none it would be gone, with its form.
    const work = request.isNavigationRequest() ? route.fulfill({ status: 204 }) : route.abort();
    return work.catch(() => undefined);
  });

  if (!send) await context.addInitScript(inPage, { door, first });

  // A socket can carry anything, and with some servers it changes something that it was opened at all.
  await context.routeWebSocket?.(/./, (socket) => {
    const { pathname } = new URL(socket.url());
    const what = `WebSocket ${withoutIds(pathname)}`;
    const isLetIn = isNamed(reads, "WebSocket", pathname);
    const server =
      send || isLetIn || isOfTools(socket.url()) ? socket.connectToServer() : undefined;
    // The page has a socket that is open and on which nobody answers.
    if (isOfTools(socket.url())) return;
    if (!isOpening) hear(what);
    if (!server) hold(what);
    socket.onMessage((message) => {
      if (!isOpening) hear(`${what}${carried(String(message))}`);
      // What a page says while it comes asks for its data.
      if (server && (send || isOpening)) server.send(message);
      else hold(what);
    });
  });

  return {
    held: own,
    listen: (hears) => listeners.push(hears),
    isHeld: (request) => kept.has(request),
    stands: () => {
      isOpening = false;
    },
  };
}

/** Says what was held back, for the end of a report. Nothing when there was nothing. */
export function heldText({ opening, after }: Held, most = 40): string[] {
  const some = (all: string[]) =>
    all.length > most
      ? `${all.slice(0, most).join(", ")} and ${all.length - most} more`
      : list(all);
  if (opening.length + after.length === 0) return [];
  // What a worker sends over a socket, and a worker that several pages share, cannot be let through. A request with
  // GET is only here because the project has named it.
  const named = opening.find((one) => !/^((Shared)?Worker|GET) | in a worker$/.test(one));
  return [
    `Kept from the server, because it would have changed something there: ${count(opening.length + after.length, "kind")} of requests.`,
    ...(after.length > 0 ? [`  After a press: ${some(after)}`] : []),
    ...(opening.length > 0
      ? [
          `  While pages opened: ${some(opening)}`,
          `  A page that shows what one of these answers was looked at without it.${named ? ` When it only reads, name it in ${paths.project}: { "reads": ["${named}"] }` : ""}`,
        ]
      : []),
  ];
}
