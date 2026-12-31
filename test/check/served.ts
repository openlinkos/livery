import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname } from "node:path";

/** Everything else that is text is a page, whatever its address says. */
const types: Record<string, string> = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
};

/** Answers with these pages as long as the work goes on. */
export async function served<Result>(
  answer: (path: string) => string | Buffer | undefined | Promise<string>,
  work: (url: string) => Promise<Result>,
): Promise<Result> {
  const server = createServer(async (request, response) => {
    const path = request.url ?? "/";
    const page = await answer(path);
    const type = types[extname(path)] ?? "text/html; charset=utf-8";
    response
      .writeHead(page ? 200 : 404, {
        "Content-Type": typeof page === "string" ? type : "font/woff2",
      })
      .end(page ?? "");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  try {
    return await work(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
