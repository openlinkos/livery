import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

/** Answers with these pages as long as the work goes on. */
export async function served<Result>(
  answer: (path: string) => string | Buffer | undefined | Promise<string>,
  work: (url: string) => Promise<Result>,
): Promise<Result> {
  const server = createServer(async (request, response) => {
    const page = await answer(request.url ?? "/");
    response
      .writeHead(page ? 200 : 404, {
        "Content-Type": typeof page === "string" ? "text/html; charset=utf-8" : "font/woff2",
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
