// SPDX-License-Identifier: GPL-3.0-or-later
import { createServer } from "node:http";
import { registerHooks } from "node:module";
import { readFile, readdir } from "node:fs/promises";
import { extname } from "node:path";
import { db } from "./runtime.mjs";

registerHooks({
  resolve(name, ctx, next) {
    if (
      name === "hatchable" ||
      ["lib/store.js", "lib/pricing.js"].includes(name)
    ) {
      return {
        shortCircuit: true,
        url: new URL(
          name === "hatchable" ? "./runtime.mjs" : "../" + name,
          import.meta.url,
        ).href,
      };
    }
    return next(name, ctx);
  },
});

const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".bin": "application/octet-stream",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};
const routes = new Map();
for (const folder of ["api", "pages"]) {
  const base = new URL("../" + folder + "/", import.meta.url);
  for (const file of await readdir(base, { recursive: true })) {
    if (!file.endsWith(".js")) continue;
    const path = file.replaceAll("\\", "/");
    routes.set(
      (folder === "api" ? "/api/" : "/") + path.slice(0, -3),
      await import(new URL(path, base)),
    );
  }
}
export function start(port = 5173) {
  const server = createServer(async (req, res) => {
    const fail = (code, message) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: message }));
    };
    try {
      const host = "127.0.0.1:" + server.address().port;
      if (
        req.headers.host !== host ||
        (req.headers.origin && req.headers.origin !== "http://" + host)
      )
        return fail(403, "Local development only");
      const url = new URL(req.url, "http://" + host);
      const path = url.pathname;
      const media = path.match(/^\/api\/media\/([a-f0-9]{32})$/);
      const handler = routes.get(media ? "/api/media/[key]" : path);
      if (!handler) {
        const file = path === "/" ? "/index.html" : path;
        if (
          req.method !== "GET" ||
          !/^\/[\w./-]+$/.test(file) ||
          file.includes("..") ||
          file.includes("//") ||
          !types[extname(file)]
        )
          return fail(404, "Not found");
        const bytes = await readFile(
          new URL("../public" + file, import.meta.url),
        );
        res.writeHead(200, { "Content-Type": types[extname(file)] });
        res.end(bytes);
        return;
      }
      if (!handler.methods?.includes(req.method))
        return fail(405, "Method not allowed");
      // Simulate an owner on loopback. This server must never be exposed publicly.
      if (!["admin", "public"].includes(handler.access))
        return fail(403, "Unsupported route");
      req.query = Object.fromEntries(url.searchParams);
      req.params = media ? { key: media[1] } : {};
      req.files = [];
      if (req.method === "POST") {
        if (req.headers.origin !== "http://" + host)
          return fail(403, "Same-origin requests only");
        let length = 0;
        const chunks = [];
        for await (const chunk of req) {
          length += chunk.length;
          if (length > 5500000) return fail(413, "Submission too large");
          chunks.push(chunk);
        }
        const body = Buffer.concat(chunks);
        const type = req.headers["content-type"] || "";
        if (type.startsWith("multipart/form-data")) {
          const data = await new Response(body, {
            headers: { "Content-Type": type },
          }).formData();
          for (const [field, value] of data)
            if (typeof value !== "string") {
              req.files.push({
                field,
                filename: value.name,
                contentType: value.type,
                buffer: Buffer.from(await value.arrayBuffer()),
              });
            }
        } else req.body = JSON.parse(body.toString("utf8") || "{}");
      }
      res.status = (code) => {
        res.statusCode = code;
        return res;
      };
      res.json = (obj) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(obj));
      };
      res.send = (body) => res.end(body);
      await handler.default(req, res);
    } catch (e) {
      if (e.code === "ENOENT") return fail(404, "Not found");
      console.error(e.message);
      if (!res.headersSent) fail(500, "Local request failed");
    }
  });
  return server.listen(port, "127.0.0.1");
}

if (import.meta.main) {
  const server = start(Number(process.env.PORT || 5173));
  server.on("listening", () =>
    console.log(
      "Local demo running at http://127.0.0.1:" +
        server.address().port +
        " with temporary data.",
    ),
  );
  process.once("SIGINT", () => server.close(() => db.close()));
}
