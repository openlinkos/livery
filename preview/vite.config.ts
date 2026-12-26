import react from "@vitejs/plugin-react";
import { type Connect, defineConfig, type Plugin } from "vite";

/**
 * What a strict server sends. A style has to work under it. The hash is that of the rules that the
 * rolling digits write into themselves; without it they work too, and the browser reports them.
 */
const policy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'sha256-HR6/MuuYfB8aijiNP5MPm3YOR8WqVmL7UkE3Q8OslTs='",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "frame-src 'self'",
].join("; ");

const port = { port: 4750, strictPort: true, host: "127.0.0.1" };

/** Every address under /view/ is the example application in one style, and all of them are one document. */
function views(): Plugin {
  const rewrite: Connect.NextHandleFunction = (request, _response, next) => {
    if (request.url?.startsWith("/view/") && request.headers.accept?.includes("text/html"))
      request.url = "/view.html";
    next();
  };
  return {
    name: "livery-views",
    configureServer: (server) => void server.middlewares.use(rewrite),
    configurePreviewServer: (server) => void server.middlewares.use(rewrite),
  };
}

export default defineConfig({
  plugins: [react(), views()],
  server: port,
  preview: { ...port, headers: { "Content-Security-Policy": policy } },
  build: { chunkSizeWarningLimit: 1500, rolldownOptions: { input: ["index.html", "view.html"] } },
});
