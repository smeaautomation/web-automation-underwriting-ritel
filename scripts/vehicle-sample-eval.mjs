import { readFile, stat } from "node:fs/promises";
import { extname, isAbsolute, join, resolve } from "node:path";

const DEFAULT_SOURCE_DIR = "D:\\Foto Train AI";
const DEFAULT_API_URL = "http://127.0.0.1:18890/screen-vehicle-damage-yolo";

const mimeByExtension = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp"
};

function parseArgs(argv) {
  const args = {
    sourceDir: process.env.VEHICLE_SAMPLE_EVAL_SOURCE_DIR || DEFAULT_SOURCE_DIR,
    apiUrl: process.env.VEHICLE_VISION_YOLO_URL || DEFAULT_API_URL,
    timeoutMs: Number(process.env.VEHICLE_SAMPLE_EVAL_TIMEOUT_MS || 180000),
    manifest: ""
  };

  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--source-dir") args.sourceDir = argv[++index] || "";
    else if (value === "--url") args.apiUrl = argv[++index] || "";
    else if (value === "--timeout-ms") args.timeoutMs = Number(argv[++index] || args.timeoutMs);
    else if (value === "--manifest") args.manifest = argv[++index] || "";
    else if (value === "--help" || value === "-h") args.help = true;
    else if (!args.manifest) args.manifest = value;
    else throw new Error(`Argumen tidak dikenal: ${value}`);
  }

  return args;
}

function printUsage() {
  console.log(`Usage:
  node scripts/vehicle-sample-eval.mjs --manifest <json-inline-or-path> [--source-dir "D:\\Foto Train AI"]

Manifest dapat berupa array atau object tunggal:
  [{"file":"Avanza (1).jpg","slot":"frontView","plateNumber":"B 1234 ABC"}]

Options:
  --manifest     JSON inline, path JSON, atau "-" untuk baca JSON dari stdin.
  --source-dir   Base folder untuk file relatif. Default: ${DEFAULT_SOURCE_DIR}
  --url          Endpoint service. Default: ${DEFAULT_API_URL}
  --timeout-ms   Timeout per foto. Default: 180000
`);
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

async function pathExists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function loadManifest(input) {
  if (!input) throw new Error("Manifest wajib diisi. Pakai --manifest <json-inline-or-path>.");

  let text = input;
  const trimmed = input.trim();
  if (trimmed === "-") {
    text = await readStdin();
  } else if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    const manifestPath = resolve(input);
    if (!(await pathExists(manifestPath))) throw new Error(`Manifest file tidak ditemukan: ${manifestPath}`);
    text = await readFile(manifestPath, "utf8");
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(`Manifest bukan JSON valid: ${error.message}`);
  }

  const items = Array.isArray(parsed) ? parsed : [parsed];
  if (!items.length) throw new Error("Manifest kosong.");

  return items.map((item, index) => {
    if (!item || typeof item !== "object") throw new Error(`Manifest item ke-${index + 1} harus object.`);
    if (!item.file) throw new Error(`Manifest item ke-${index + 1} wajib punya file.`);
    if (!item.slot) throw new Error(`Manifest item ke-${index + 1} wajib punya slot.`);
    return {
      file: String(item.file),
      slot: String(item.slot),
      plateNumber: String(item.plateNumber || "")
    };
  });
}

async function imageToDataUrl(path) {
  const extension = extname(path).toLowerCase();
  const mime = mimeByExtension[extension];
  if (!mime) throw new Error(`Unsupported image extension: ${extension || "(none)"}`);
  const data = await readFile(path);
  return `data:${mime};base64,${data.toString("base64")}`;
}

function resolveImagePath(sourceDir, file) {
  return isAbsolute(file) ? file : join(sourceDir, file);
}

async function postJson(url, payload, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const text = await response.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }
    if (!response.ok) {
      const message = json?.message || json?.error || text || `HTTP ${response.status}`;
      throw new Error(`Service mengembalikan ${response.status}: ${message}`);
    }
    return json;
  } catch (error) {
    if (error.name === "AbortError") throw new Error(`Timeout setelah ${Math.round(timeoutMs / 1000)} detik.`);
    if (error.cause?.code === "ECONNREFUSED" || /ECONNREFUSED|fetch failed/i.test(error.message)) {
      throw new Error(`Service vehicle vision tidak bisa dihubungi di ${url}. Pastikan service sudah berjalan; skrip ini tidak me-restart service.`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function summarizeResponse(item, imagePath, result, elapsedMs) {
  const evidence = result?.evidence || {};
  const viewValidation = result?.view_validation || {};
  const plateValidation = result?.plate_validation || {};
  const decision = result?.decision || {};
  return {
    file: item.file,
    image_path: imagePath,
    slot: item.slot,
    detected_view: evidence.detected_view || viewValidation.detected_view || "unknown",
    view_status: viewValidation.status || result?.photo_validity?.status || "unknown",
    plate_status: plateValidation.status || "unknown",
    decision: decision.result || decision.action || decision.status || "unknown",
    reason: decision.reason || plateValidation.reason || viewValidation.reason || "",
    elapsed: `${elapsedMs}ms`
  };
}

async function evaluateOne(item, sourceDir, apiUrl, timeoutMs) {
  const startedAt = Date.now();
  const imagePath = resolveImagePath(sourceDir, item.file);
  const imageDataUrl = await imageToDataUrl(imagePath);
  const result = await postJson(apiUrl, {
    declaredData: {
      slot: item.slot,
      plateNumber: item.plateNumber
    },
    imageDataUrl
  }, timeoutMs);
  return summarizeResponse(item, imagePath, result, Date.now() - startedAt);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    return;
  }

  const manifest = await loadManifest(args.manifest);
  const sourceDir = resolve(args.sourceDir);
  const rows = [];

  for (const item of manifest) {
    try {
      rows.push(await evaluateOne(item, sourceDir, args.apiUrl, args.timeoutMs));
    } catch (error) {
      rows.push({
        file: item.file,
        image_path: resolveImagePath(sourceDir, item.file),
        slot: item.slot,
        detected_view: "error",
        view_status: "error",
        plate_status: "error",
        decision: "error",
        reason: error.message,
        elapsed: "-"
      });
    }
  }

  console.table(rows.map(({ image_path, ...row }) => row));
  console.log(JSON.stringify(rows, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
