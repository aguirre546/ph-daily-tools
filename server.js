import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const SRC_DIR = path.join(__dirname, "src");
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function safeJoin(root, requestPath) {
  const decoded = decodeURIComponent(requestPath);
  const resolved = path.normalize(path.join(root, decoded));
  if (!resolved.startsWith(root)) {
    return null;
  }
  return resolved;
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, headers);
  res.end(body);
}

function serveFile(res, filePath) {
  fs.readFile(filePath, (error, data) => {
    if (error) {
      send(res, error.code === "ENOENT" ? 404 : 500, "Not found", {
        "Content-Type": "text/plain; charset=utf-8",
      });
      return;
    }
    const type = MIME[path.extname(filePath)] || "application/octet-stream";
    send(res, 200, data, {
      "Content-Type": type,
      "Cache-Control": "no-cache",
    });
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    send(res, 405, "Method not allowed", {
      "Content-Type": "text/plain; charset=utf-8",
    });
    return;
  }

  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  let pathname = url.pathname;

  if (pathname === "/") {
    serveFile(res, path.join(PUBLIC_DIR, "index.html"));
    return;
  }

  if (pathname.startsWith("/src/")) {
    const filePath = safeJoin(SRC_DIR, pathname.slice("/src/".length));
    if (!filePath) {
      send(res, 403, "Forbidden", { "Content-Type": "text/plain; charset=utf-8" });
      return;
    }
    serveFile(res, filePath);
    return;
  }

  const publicPath = safeJoin(PUBLIC_DIR, pathname.replace(/^\/+/, ""));
  if (!publicPath) {
    send(res, 403, "Forbidden", { "Content-Type": "text/plain; charset=utf-8" });
    return;
  }
  serveFile(res, publicPath);
});

server.listen(PORT, HOST, () => {
  console.log(`PH Remote & Ops Helper running at http://${HOST}:${PORT}`);
});
