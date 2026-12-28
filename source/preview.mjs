import http from "node:http";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("./dist/", import.meta.url));
const files = new Set(
  (await readdir(root, { recursive: true })).map((f) =>
    f.replaceAll("\\", "/"),
  ),
);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".mp3": "audio/mpeg",
};
http
  .createServer(async (req, res) => {
    try {
      const uri = new URL(req.url, "http://127.0.0.1");
      const file = uri.pathname.slice(1) || "index.html";
      if (
        req.headers.host !== "127.0.0.1:4197" ||
        !files.has(file) ||
        !mime[path.extname(file)]
      )
        throw Error();
      const data = await readFile(path.join(root, file));
      res.writeHead(200, {
        "Content-Type": mime[path.extname(file)],
        "Cache-Control": "no-store",
      });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end();
    }
  })
  .listen(4197, "127.0.0.1", () => console.log("http://127.0.0.1:4197/"));
