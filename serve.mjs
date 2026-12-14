import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4174);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ico": "image/x-icon",
};

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);
  let relPath = decodeURIComponent(reqUrl.pathname);

  // Handle Next.js Image Optimization endpoint locally
  if (relPath === "/_next/image") {
    const innerUrl = reqUrl.searchParams.get("url");
    if (innerUrl && innerUrl.startsWith("/")) {
      relPath = innerUrl.split("?")[0];
    }
  }

  // Silence PostHog local proxy requests cleanly on localhost
  if (relPath.startsWith("/ph-ingest/")) {
    if (relPath.endsWith(".js")) {
      res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8" });
      res.end("");
      return;
    }
    res.writeHead(204);
    res.end();
    return;
  }

  if (relPath === "/") relPath = "/index.html";

  const filePath = path.resolve(ROOT, "." + relPath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  let target = filePath;
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, "index.html");
  }

  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": "no-cache",
  });
  fs.createReadStream(target).pipe(res);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Serving ${ROOT} at http://localhost:${PORT}`);
});
