import { createReadStream, existsSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const PORT = Number(process.env.OUTPUT_STATIC_PORT || 18889);
const ROOT = resolve(process.env.OUTPUT_STATIC_ROOT || "output");

const mimeByExtension = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml"
};

function send(response, statusCode, body, headers = {}) {
  response.writeHead(statusCode, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    ...headers
  });
  response.end(body);
}

function sendJson(response, statusCode, payload) {
  send(response, statusCode, JSON.stringify(payload, null, 2), {
    "Content-Type": "application/json; charset=utf-8"
  });
}

function safePath(pathname) {
  const clean = decodeURIComponent(pathname).replace(/^\/+/, "") || "vehicle-vision-lab.html";
  const candidate = resolve(ROOT, clean);
  if (candidate !== ROOT && !candidate.startsWith(`${ROOT}${sep}`)) return null;
  return candidate;
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", `http://${request.headers.host || "127.0.0.1"}`);

    if (request.method === "OPTIONS") {
      send(response, 204, "");
      return;
    }

    const labelMatch = url.pathname.match(/^\/api\/object-labels\/([^/]+)$/);
    if (labelMatch) {
      const datasetId = decodeURIComponent(labelMatch[1]);
      const labelsPath = resolve(ROOT, "vision-eval-images", datasetId, "object-labels.json");
      if (!labelsPath.startsWith(`${ROOT}${sep}`)) {
        sendJson(response, 400, { message: "Invalid dataset id." });
        return;
      }

      if (request.method === "GET") {
        if (!existsSync(labelsPath)) {
          sendJson(response, 200, { labels: {}, count: 0, updatedAt: null });
          return;
        }
        const payload = JSON.parse(await readFile(labelsPath, "utf8"));
        sendJson(response, 200, {
          labels: payload.labels || {},
          count: Object.keys(payload.labels || {}).length,
          updatedAt: payload.updatedAt || null
        });
        return;
      }

      if (request.method === "POST") {
        let body = "";
        for await (const chunk of request) body += chunk;
        const payload = JSON.parse(body || "{}");
        const labels = payload.labels || {};
        const updatedAt = new Date().toISOString();
        await mkdir(resolve(ROOT, "vision-eval-images", datasetId), { recursive: true });
        await writeFile(labelsPath, JSON.stringify({ datasetId, updatedAt, labels }, null, 2));
        sendJson(response, 200, { count: Object.keys(labels).length, updatedAt });
        return;
      }

      sendJson(response, 405, { message: "Method not allowed." });
      return;
    }

    const filePath = safePath(url.pathname);
    if (!filePath || !existsSync(filePath)) {
      send(response, 404, "Not found", { "Content-Type": "text/plain; charset=utf-8" });
      return;
    }

    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) {
      send(response, 404, "Not found", { "Content-Type": "text/plain; charset=utf-8" });
      return;
    }

    response.writeHead(200, {
      "Content-Type": mimeByExtension[extname(filePath).toLowerCase()] || "application/octet-stream",
      "Content-Length": fileStat.size,
      "Access-Control-Allow-Origin": "*"
    });
    createReadStream(filePath).pipe(response);
  } catch (error) {
    send(response, 500, error.message || "Static server error", { "Content-Type": "text/plain; charset=utf-8" });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Output static server ready on http://127.0.0.1:${PORT}`);
});
