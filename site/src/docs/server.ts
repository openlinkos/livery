// The server that the examples of the documentation talk to. Their code is what a project writes, and
// here it is in the browser: it answers after a moment, and forgets everything.

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));
const people = ["Ada", "Bob", "Lin", "Noor", "Zoé"];
const machines = ["api-gateway", "db-primary", "db-replica", "edge-fra", "web-1", "web-2"];
const thatHave = (names: readonly string[], words: string) =>
  JSON.stringify(
    names
      .filter((name) => name.toLowerCase().includes(words.toLowerCase()))
      .map((name) => ({ id: name.toLowerCase(), label: name })),
  );

export async function fetch(address: string, request: RequestInit = {}): Promise<Response> {
  await wait(700);
  const { pathname, searchParams } = new URL(address, "https://server.test");
  const words = searchParams.get("words") ?? "";
  if (pathname === "/api/second-factor") {
    return new Response("", { status: request.body === "123456" ? 200 : 401 });
  }
  if (pathname.endsWith("/password")) return new Response("kelp-Vane-41-harbour");
  if (pathname === "/api/people") return new Response(thatHave(people, words));
  if (pathname === "/api/machines" && !request.method) {
    return new Response(thatHave(machines, words));
  }
  return new Response("[]");
}

/** Keeps nothing on the device of the reader. */
export const localStorage = { getItem: () => null, setItem: () => {} };

const log = [
  "GET /health 200 3 ms",
  "GET /v1/machines 200 41 ms",
  "POST /v1/monitors 201 88 ms",
  "GET /v1/alerts 200 27 ms",
  "worker 3 took job 81204",
  "job 81204 done in 1.2 s",
];

/** A log that goes on. */
export class EventSource {
  onopen?: () => void;
  onmessage?: (event: { readonly data: string }) => void;
  #timers: ReturnType<typeof setTimeout>[] = [];
  constructor(_: string) {
    let count = 0;
    const next = () => {
      const text = log[count % log.length];
      this.onmessage?.({
        data: JSON.stringify({ id: String(count++), at: new Date().toISOString(), text }),
      });
    };
    this.#timers.push(
      setTimeout(() => this.onopen?.(), 600),
      setInterval(next, 1400),
    );
  }
  close(): void {
    for (const timer of this.#timers) clearTimeout(timer);
  }
}

const prompt = "\x1b[32mada@web-01\x1b[0m:~$ ";
const said: Readonly<Record<string, string>> = {
  ls: "backup.sh  logs  releases",
  uptime: " 14:02:11 up 41 days,  3:17,  1 user,  load average: 0.08, 0.11, 0.09",
  whoami: "ada",
  "": "",
};

/** A shell that knows three commands. */
export class WebSocket {
  binaryType = "arraybuffer";
  onopen?: () => void;
  onmessage?: (event: { readonly data: ArrayBuffer }) => void;
  #line = "";
  #timer: ReturnType<typeof setTimeout>;
  constructor(_: string) {
    this.#timer = setTimeout(() => {
      this.onopen?.();
      this.#write(prompt);
    }, 700);
  }
  #write(text: string): void {
    this.onmessage?.({ data: new TextEncoder().encode(text).buffer });
  }
  send(data: string): void {
    // The size of the window.
    if (data.startsWith("{")) return;
    for (const key of data) {
      if (key === "\r") {
        const answer = said[this.#line.trim()] ?? `${this.#line.trim()}: command not found`;
        this.#write(`\r\n${answer}${answer && "\r\n"}${prompt}`);
        this.#line = "";
      } else if (key === "\x7f") {
        if (this.#line) this.#write("\b \b");
        this.#line = this.#line.slice(0, -1);
      } else if (key >= " ") {
        this.#line += key;
        this.#write(key);
      }
    }
  }
  close(): void {
    clearTimeout(this.#timer);
  }
}

/** Takes a file in two seconds, and says how far it is. */
export class XMLHttpRequest {
  readonly upload: {
    onprogress?: (at: { readonly loaded: number; readonly total: number }) => void;
  } = {};
  open(): void {}
  send(): void {
    let loaded = 0;
    const timer = setInterval(() => {
      loaded += 5;
      this.upload.onprogress?.({ loaded, total: 100 });
      if (loaded >= 100) clearInterval(timer);
    }, 100);
  }
}
