import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin, ViteDevServer } from "vite";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const port = Number(process.env.PORT) || 5173;

/** Serves api/chat.ts during `vite` so local dev matches the Vercel function. */
function askKochiDevApi(): Plugin {
  return {
    name: "ask-kochi-dev-api",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? "").split("?")[0]?.replace(/\/$/, "") || "/";
        if (pathname !== "/api/chat") {
          next();
          return;
        }
        void serveChat(server, req, res);
      });
    },
  };
}

async function serveChat(server: ViteDevServer, req: IncomingMessage, res: ServerResponse) {
  try {
    const mod = (await server.ssrLoadModule("/src/server/handler.ts")) as {
      GET: () => Response;
      POST: (request: Request) => Promise<Response>;
    };
    if (req.method === "GET") {
      await writeResponse(res, mod.GET());
      return;
    }
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.setHeader("content-type", "application/json; charset=utf-8");
      res.setHeader("allow", "POST");
      res.end(JSON.stringify({ error: "Use POST." }));
      return;
    }
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
    }
    const contentType = req.headers["content-type"];
    const request = new Request("http://127.0.0.1/api/chat", {
      method: "POST",
      headers: {
        "content-type": Array.isArray(contentType) ? contentType[0] ?? "application/json" : contentType ?? "application/json",
      },
      body: Buffer.concat(chunks).toString("utf8"),
    });
    await writeResponse(res, await mod.POST(request));
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Ask Kochi failed to start");
    if (res.headersSent || res.writableEnded) return;
    res.statusCode = 500;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Ask Kochi failed to start." }));
  }
}

async function writeResponse(res: ServerResponse, response: Response) {
  res.statusCode = response.status;
  const headers = new Map<string, string>();
  response.headers.forEach((value, key) => {
    headers.set(key, value);
  });
  for (const [key, value] of headers) res.setHeader(key, value);
  res.end(Buffer.from(await response.arrayBuffer()));
}

export default defineConfig({
  plugins: [react(), askKochiDevApi()],
  server: {
    host: "0.0.0.0",
    port,
  },
  preview: {
    host: "0.0.0.0",
    port: Number(process.env.PORT) || 4173,
  },
});
