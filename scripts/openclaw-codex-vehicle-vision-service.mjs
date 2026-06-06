import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { homedir } from "node:os";
import { VEHICLE_DAMAGE_PROMPT_VERSION, applyVehicleDamageRules, requiredViewForSlot } from "./vehicle-damage-rules.mjs";
import { DEFAULT_YOLO_MODEL_FILE, VEHICLE_YOLO_VERSION, buildYoloVehicleEvidence, runYoloDamageModel } from "./vehicle-yolo-damage.mjs";
import { VEHICLE_FAST_SCREEN_VERSION, applyFastVehiclePhotoSetValidation, applyFastVehicleScreenRules, canonicalFastSetSlot, normalizeRequiredSlotsForSet, prewarmFastVehicleScreenWorker, runFastVehicleScreen } from "./vehicle-fast-screen.mjs";

const PORT = Number(process.env.OPENCLAW_CODEX_VEHICLE_VISION_PORT || 18890);
const WORKSPACE = resolve(process.env.OPENCLAW_CODEX_WORKSPACE || process.cwd());
const MEDIA_DIR = join(homedir(), ".openclaw", "workspace", "codex-bridge", "media", "vehicle-vision-service");
const CACHE_DIR = join(homedir(), ".openclaw", "workspace", "codex-bridge", "cache", "vehicle-vision-service");
const AUDIT_DIR = join(homedir(), ".openclaw", "workspace", "codex-bridge", "audit", "vehicle-vision-service");
const SESSION_ID = "019e0b7e-2cc7-7a61-8ef6-4edfa9963abb";
const MAX_BODY_BYTES = Number(process.env.OPENCLAW_CODEX_MAX_BODY_BYTES || 90 * 1024 * 1024);
const CODEX_TIMEOUT_MS = Number(process.env.OPENCLAW_CODEX_TIMEOUT_MS || 240000);
const PROMPT_VERSION = VEHICLE_DAMAGE_PROMPT_VERSION;
const CODEX_MODEL = process.env.OPENCLAW_CODEX_MODEL || "gpt-5.4-mini";
const DEFAULT_MODEL = `${CODEX_MODEL}-codex-oauth`;
const YOLO_MODEL_PATH = resolve(process.env.VEHICLE_YOLO_MODEL_PATH || join(WORKSPACE, "models", "vehicle-damage", DEFAULT_YOLO_MODEL_FILE));
const YOLO_CONFIDENCE = Number(process.env.VEHICLE_YOLO_CONFIDENCE || 0.2);
const YOLO_IMAGE_SIZE = Number(process.env.VEHICLE_YOLO_IMAGE_SIZE || 1024);
const YOLO_TIMEOUT_MS = Number(process.env.VEHICLE_YOLO_TIMEOUT_MS || 90000);
const DEFAULT_FAST_SCREEN_TIMEOUT_MS = 45000;
const inFlight = new Map();

loadLocalEnv();

class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function loadLocalEnv() {
  const envPath = join(WORKSPACE, ".env.local");
  if (!existsSync(envPath)) return;

  const content = readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index <= 0) continue;

    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization"
  });
  response.end(JSON.stringify(payload, null, 2));
}

function fastScreenTimeoutMs() {
  return Number(process.env.VEHICLE_FAST_SCREEN_TIMEOUT_MS || DEFAULT_FAST_SCREEN_TIMEOUT_MS);
}

async function readJsonBody(request) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) {
      throw new HttpError(413, "Payload foto terlalu besar. Kompres foto atau turunkan resolusi.");
    }
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "Request body harus berupa JSON valid.");
  }
}

async function saveDataUrl(dataUrl) {
  const match = String(dataUrl || "").match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i);
  if (!match) {
    throw new HttpError(400, "imageDataUrl harus berupa data URL image/jpeg, image/png, atau image/webp.");
  }

  const extensionByMime = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };
  const mime = match[1].toLowerCase();
  const extension = extensionByMime[mime] || "jpg";
  const imageBuffer = Buffer.from(match[2], "base64");
  if (!isValidImageBuffer(imageBuffer, mime)) {
    throw new HttpError(400, "File yang diupload bukan gambar valid. Upload ulang foto asli JPEG, PNG, atau WEBP.");
  }
  const filePath = join(MEDIA_DIR, `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID()}.${extension}`);
  await mkdir(MEDIA_DIR, { recursive: true });
  await writeFile(filePath, imageBuffer);
  return filePath;
}

function isValidImageBuffer(buffer, mime) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  if (mime === "image/jpeg" || mime === "image/jpg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === "image/png") {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mime === "image/webp") {
    return buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  }
  return false;
}

function cacheKeyFor({ declaredData, imageDataUrl }) {
  const normalized = {
    promptVersion: PROMPT_VERSION,
    slot: declaredData?.slot || "",
    requiredView: declaredData?.requiredView || "",
    vehicleType: declaredData?.vehicleType || "",
    plateNumber: declaredData?.plateNumber || "",
    color: declaredData?.color || "",
    notes: declaredData?.notes || "",
    imageDataUrl
  };
  return createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
}

function batchCacheKeyFor({ photos }) {
  const normalized = {
    promptVersion: PROMPT_VERSION,
    photos: photos.map((photo) => ({
      declaredData: {
        slot: photo.declaredData?.slot || "",
        requiredView: photo.declaredData?.requiredView || "",
        vehicleType: photo.declaredData?.vehicleType || "",
        plateNumber: photo.declaredData?.plateNumber || "",
        color: photo.declaredData?.color || "",
        notes: photo.declaredData?.notes || ""
      },
      imageDataUrl: photo.imageDataUrl
    }))
  };
  return createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
}

function imageHashFor(imageDataUrl) {
  return createHash("sha256").update(String(imageDataUrl || "")).digest("hex");
}

function validateAnalyzeBody(body) {
  if (!body || typeof body !== "object") throw new HttpError(400, "Request body JSON wajib diisi.");
  if (!body.declaredData || typeof body.declaredData !== "object") throw new HttpError(400, "declaredData wajib diisi.");
  if (!body.declaredData.slot) throw new HttpError(400, "Slot foto kendaraan wajib diisi.");
  if (!body.imageDataUrl) throw new HttpError(400, "Foto kendaraan wajib diupload.");
}

function validateBatchAnalyzeBody(body) {
  if (!body || typeof body !== "object") throw new HttpError(400, "Request body JSON wajib diisi.");
  if (!Array.isArray(body.photos) || !body.photos.length) throw new HttpError(400, "photos wajib berisi minimal 1 foto.");
  if (body.photos.length > 12) throw new HttpError(400, "Maksimal 12 foto per batch.");
  if (body.requiredSlots !== undefined) {
    if (!Array.isArray(body.requiredSlots)) throw new HttpError(400, "requiredSlots wajib berupa array slot.");
    if (!body.requiredSlots.length) throw new HttpError(400, "requiredSlots wajib berisi minimal 1 slot.");
    const invalidSlots = body.requiredSlots.filter((slot) => !canonicalFastSetSlot(slot));
    if (invalidSlots.length) throw new HttpError(400, `requiredSlots tidak dikenal: ${invalidSlots.join(", ")}`);
    body.requiredSlots = normalizeRequiredSlotsForSet(body.requiredSlots);
  }
  for (const [index, photo] of body.photos.entries()) {
    if (!photo?.declaredData || typeof photo.declaredData !== "object") throw new HttpError(400, `declaredData wajib diisi untuk foto ke-${index + 1}.`);
    if (!photo.declaredData.slot) throw new HttpError(400, `Slot foto wajib diisi untuk foto ke-${index + 1}.`);
    if (!photo.imageDataUrl) throw new HttpError(400, `imageDataUrl wajib diisi untuk foto ke-${index + 1}.`);
  }
}

async function readCache(cacheKey) {
  const cachePath = join(CACHE_DIR, `${cacheKey}.json`);
  if (!existsSync(cachePath)) return null;
  return normalizePayload(JSON.parse(await readFile(cachePath, "utf8")));
}

async function writeCache(cacheKey, payload) {
  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(join(CACHE_DIR, `${cacheKey}.json`), JSON.stringify(normalizePayload(payload), null, 2), "utf8");
}

async function writeAuditLog({ cacheKey, imageHash, declaredData, payload }) {
  const auditId = `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID()}`;
  const auditPayload = {
    auditId,
    loggedAt: new Date().toISOString(),
    promptVersion: PROMPT_VERSION,
    cacheKey: cacheKey.slice(0, 12),
    imageHash: imageHash.slice(0, 16),
    declaredData,
    provider: payload.provider,
    model: payload.model,
    sessionId: payload.sessionId,
    cache: payload.cache,
    elapsedMs: payload.elapsedMs,
    analyzedAt: payload.analyzedAt,
    imagePath: payload.imagePath,
    evidence: payload.evidence,
    photoValidity: payload.photo_validity,
    viewValidation: payload.view_validation,
    damageAssessment: payload.damage_assessment,
    decision: payload.decision,
    underwritingRules: payload.underwritingRules,
    raw: payload.raw || null
  };
  await mkdir(AUDIT_DIR, { recursive: true });
  await writeFile(join(AUDIT_DIR, `${auditId}.json`), JSON.stringify(auditPayload, null, 2), "utf8");
  return auditId;
}

function normalizePayload(payload) {
  return {
    ...payload,
    promptVersion: payload?.promptVersion || PROMPT_VERSION,
    decisionSource: payload?.decisionSource || "vehicle_damage_evidence_plus_rules",
    underwritingRules: payload?.underwritingRules || { applied: false, flags: [] }
  };
}

function buildPrompt(declaredData = {}) {
  const requiredView = declaredData.requiredView || requiredViewForSlot(declaredData.slot);
  return `Review 1 foto kendaraan bermotor untuk underwriting produksi sebagai VEHICLE DAMAGE EVIDENCE EXTRACTOR.
Deklarasi:
- slot foto=${declaredData.slot || "-"}
- required_view=${requiredView}
- jenis kendaraan=${declaredData.vehicleType || "-"}
- nomor polisi=${declaredData.plateNumber || "-"}
- warna=${declaredData.color || "-"}
- produk=${declaredData.productType || "-"}
- catatan=${declaredData.notes || "-"}

Tugasmu BUKAN memutuskan accept/reject. Tugasmu hanya mengekstrak bukti visual yang terlihat dan menyebut unknown jika tidak cukup bukti.

Ambil bukti:
- apakah kendaraan terlihat jelas;
- detected_view: front, rear, right_side, left_side, front_angle, side, interior_dashboard, speedometer, vin, document, unknown;
- apakah foto sesuai slot/angle yang diminta;
- apakah plat terlihat pada foto depan/belakang;
- apakah odometer/speedometer terlihat pada slot dashboard/speedometer;
- apakah VIN/nomor rangka terlihat pada slot VIN;
- kualitas foto: good, acceptable, poor;
- apakah foto terindikasi screenshot/foto layar;
- part kendaraan yang terlihat: front_bumper, rear_bumper, hood, trunk, front_left_fender, front_right_fender, rear_left_fender, rear_right_fender, left_front_door, left_rear_door, right_front_door, right_rear_door, left_side_panel, right_side_panel, side_skirt_left, side_skirt_right, headlight_left, headlight_right, tail_light_left, tail_light_right, windshield, mirror, wheel, dashboard, odometer, vin, license_plate;
- damage yang terlihat: scratch/lecet, dent/penyok, crack/retak, broken/pecah, missing_part, rust/karat, repaint/belang cat, flood_trace;
- severity damage: minor, moderate, severe, unknown;
- lokasi damage dalam box [x1,y1,x2,y2] jika kamu bisa memperkirakan. Jika tidak yakin, isi null.

Aturan penting:
- Jangan menebak damage kalau bukti visual tidak cukup.
- Untuk foto samping, periksa pintu depan, pintu belakang, side skirt/rocker panel, fender depan, fender belakang, dan panel bawah satu per satu.
- Baret/lecet yang panjang atau terlihat jelas di pintu/panel samping wajib dicatat, walaupun tidak ada penyok.
- Jangan tulis part "unknown" jika lokasi masih bisa dipetakan ke pintu, fender, side skirt, bumper, kap, bagasi, lampu, kaca, atau spion.
- Untuk damage kecil, tetap catat sebagai evidence, jangan langsung keputusan.
- Jika slot meminta depan tetapi foto tampak samping, tulis detected_view sesuai foto.
- Gunakan Bahasa Indonesia singkat pada evidence.`;
}

function buildCodexPrompt({ declaredData = {} }) {
  return `${buildPrompt(declaredData)}

Foto sudah dilampirkan sebagai image input. Jangan baca path sebagai teks.

Kembalikan hanya JSON valid. Jangan pakai markdown, jangan beri komentar di luar JSON.

Format JSON wajib:
{"slot":string,"required_view":string,"detected_view":"front|rear|right_side|left_side|front_angle|side|interior_dashboard|speedometer|vin|document|unknown","vehicle_visible":boolean,"vehicle_type":string,"plate_visible":boolean,"odometer_visible":boolean,"vin_visible":boolean,"screenshot_suspected":boolean,"quality":"good|acceptable|poor","quality_issues":string[],"detected_parts":string[],"damages":[{"part":string,"type":"scratch|dent|crack|broken|missing_part|rust|repaint|flood_trace|unknown","severity":"minor|moderate|severe|unknown","confidence":number,"evidence":string,"box":null|number[]}],"cannot_determine":string[],"evidence_confidence":number,"notes":string}`;
}

function buildBatchCodexPrompt({ photos = [] }) {
  const declarations = photos.map((photo, index) => {
    const declaredData = photo.declaredData || {};
    const requiredView = declaredData.requiredView || requiredViewForSlot(declaredData.slot);
    return `Foto ${index + 1}:
- file_id=${photo.fileId}
- slot foto=${declaredData.slot || "-"}
- required_view=${requiredView}
- jenis kendaraan=${declaredData.vehicleType || "-"}
- nomor polisi=${declaredData.plateNumber || "-"}
- warna=${declaredData.color || "-"}
- catatan=${declaredData.notes || "-"}`;
  }).join("\n\n");

  return `Review beberapa foto kendaraan bermotor untuk underwriting produksi sebagai VEHICLE DAMAGE EVIDENCE EXTRACTOR.

Deklarasi foto:
${declarations}

Tugasmu BUKAN memutuskan accept/reject. Tugasmu hanya mengekstrak bukti visual yang terlihat per foto.

Untuk setiap foto:
- Cocokkan urutan image input dengan Foto 1, Foto 2, dan seterusnya.
- Deteksi view: front, rear, right_side, left_side, front_angle, side, interior_dashboard, speedometer, vin, document, unknown.
- Validasi apakah kendaraan terlihat, kualitas foto, screenshot/foto layar, plat pada depan/belakang, odometer pada dashboard/speedometer, VIN pada slot VIN.
- Untuk damage, scan panel secara sistematis:
  front: bumper, grille, hood, headlight, fender kiri/kanan;
  rear: rear bumper, trunk, tail light kiri/kanan, rear glass;
  side: front door, rear door, side skirt/rocker, front fender, rear fender, mirror, wheel.
- Untuk foto side/left_side/right_side, WAJIB isi panel_inspection untuk minimal pintu depan, pintu belakang, side skirt/rocker, fender depan, dan fender belakang yang tampak.
- Status panel_inspection hanya boleh clean, damaged, suspected, atau not_visible. Jangan kosong.
- Jangan menyebut foto side clean sebelum semua pintu, panel bawah, side skirt/rocker, dan fender yang terlihat sudah diperiksa.
- Catat baret/lecet memanjang di pintu/panel samping walaupun tidak ada penyok.
- Jangan tulis part unknown jika lokasi masih bisa dipetakan ke pintu, fender, side skirt, bumper, kap, bagasi, lampu, kaca, atau spion.
- Jangan mengada-ada. Kalau ragu, tetap catat dengan confidence rendah dan evidence singkat.
- Confidence harus bermakna: 0.80-0.95 jelas terlihat, 0.60-0.79 terlihat tapi bisa dipengaruhi refleksi/pencahayaan, 0.40-0.59 samar, <0.40 abaikan kecuali diminta sebagai catatan ragu.

Kembalikan hanya JSON valid. Jangan pakai markdown.

Format JSON wajib:
{"photos":[{"file_id":string,"slot":string,"required_view":string,"detected_view":"front|rear|right_side|left_side|front_angle|side|interior_dashboard|speedometer|vin|document|unknown","vehicle_visible":boolean,"vehicle_type":string,"plate_visible":boolean,"odometer_visible":boolean,"vin_visible":boolean,"screenshot_suspected":boolean,"quality":"good|acceptable|poor","quality_issues":string[],"detected_parts":string[],"panel_inspection":[{"part":string,"status":"clean|damaged|suspected|not_visible","damage_type":"scratch|dent|crack|broken|missing_part|rust|repaint|flood_trace|unknown","severity":"minor|moderate|severe|unknown","confidence":number,"evidence":string}],"damages":[{"part":string,"type":"scratch|dent|crack|broken|missing_part|rust|repaint|flood_trace|unknown","severity":"minor|moderate|severe|unknown","confidence":number,"evidence":string,"box":null|number[]}],"cannot_determine":string[],"evidence_confidence":number,"notes":string}]}`;
}

function parseJson(value) {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {}

  const first = value.indexOf("{");
  const last = value.lastIndexOf("}");
  if (first >= 0 && last > first) {
    return JSON.parse(value.slice(first, last + 1));
  }
  throw new Error("Vision model tidak mengembalikan JSON valid.");
}

function getCodexExecutable() {
  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) return join(localAppData, "OpenAI", "Codex", "bin", "codex.exe");
  return "codex";
}

async function callCodexVision({ declaredData, imagePath }) {
  await mkdir(MEDIA_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outputFile = join(MEDIA_DIR, `${stamp}-${randomUUID()}-codex-output.md`);
  const prompt = buildCodexPrompt({ declaredData, imagePath });

  const output = await new Promise((resolveRun, rejectRun) => {
    const child = spawn(
      getCodexExecutable(),
      [
        "exec",
        prompt,
        "--image",
        imagePath,
        "--model",
        CODEX_MODEL,
        "--ephemeral",
        "--ignore-rules",
        "--ignore-user-config",
        "-c",
        "model_reasoning_effort=\"low\"",
        "-c",
        "features.plugins=false",
        "--skip-git-repo-check",
        "--output-last-message",
        outputFile
      ],
      { cwd: WORKSPACE, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }
    );

    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill();
      rejectRun(new Error(`Codex timeout setelah ${Math.round(CODEX_TIMEOUT_MS / 1000)} detik.`));
    }, CODEX_TIMEOUT_MS);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      rejectRun(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        rejectRun(new Error(stderr || `Codex CLI gagal dengan exit code ${code}.`));
        return;
      }
      readFile(outputFile, "utf8")
        .then((fileOutput) => resolveRun(fileOutput || stdout))
        .catch(() => resolveRun(stdout));
    });
  });

  try {
    return { result: parseJson(output), raw: output };
  } catch (error) {
    console.error(`[${new Date().toISOString()}] invalid vehicle Codex output:\n${output}`);
    throw error;
  }
}

async function callCodexVisionBatch({ photos }) {
  await mkdir(MEDIA_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outputFile = join(MEDIA_DIR, `${stamp}-${randomUUID()}-codex-batch-output.md`);
  const prompt = buildBatchCodexPrompt({ photos });
  const imageArgs = photos.flatMap((photo) => ["--image", photo.imagePath]);

  const output = await new Promise((resolveRun, rejectRun) => {
    const child = spawn(
      getCodexExecutable(),
      [
        "exec",
        prompt,
        ...imageArgs,
        "--model",
        CODEX_MODEL,
        "--ephemeral",
        "--ignore-rules",
        "--ignore-user-config",
        "-c",
        "model_reasoning_effort=\"low\"",
        "-c",
        "features.plugins=false",
        "--skip-git-repo-check",
        "--output-last-message",
        outputFile
      ],
      { cwd: WORKSPACE, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }
    );

    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill();
      rejectRun(new Error(`Codex batch timeout setelah ${Math.round(CODEX_TIMEOUT_MS / 1000)} detik.`));
    }, CODEX_TIMEOUT_MS);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      rejectRun(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        rejectRun(new Error(stderr || `Codex CLI batch gagal dengan exit code ${code}.`));
        return;
      }
      readFile(outputFile, "utf8")
        .then((fileOutput) => resolveRun(fileOutput || stdout))
        .catch(() => resolveRun(stdout));
    });
  });

  try {
    return { result: parseJson(output), raw: output };
  } catch (error) {
    console.error(`[${new Date().toISOString()}] invalid vehicle Codex batch output:\n${output}`);
    throw error;
  }
}

async function handleAnalyze(request, response) {
  const startedAt = Date.now();
  const body = await readJsonBody(request);
  validateAnalyzeBody(body);

  const declaredData = {
    ...body.declaredData,
    requiredView: body.declaredData.requiredView || requiredViewForSlot(body.declaredData.slot)
  };
  const cacheKey = cacheKeyFor({ declaredData, imageDataUrl: body.imageDataUrl });
  const imageHash = imageHashFor(body.imageDataUrl);
  const shortCacheKey = cacheKey.slice(0, 12);
  const bypassCache = Boolean(body.forceRefresh);
  const cached = bypassCache ? null : await readCache(cacheKey);
  if (cached) {
    const payload = normalizePayload({
      ...cached,
      cache: "hit",
      cacheKey: shortCacheKey,
      elapsedMs: Date.now() - startedAt
    });
    const auditId = await writeAuditLog({ cacheKey, imageHash, declaredData, payload });
    sendJson(response, 200, { ...payload, auditId });
    return;
  }

  if (!bypassCache && inFlight.has(cacheKey)) {
    const sharedPayload = await inFlight.get(cacheKey);
    const payload = normalizePayload({
      ...sharedPayload,
      cache: "shared",
      cacheKey: shortCacheKey,
      elapsedMs: Date.now() - startedAt
    });
    const auditId = await writeAuditLog({ cacheKey, imageHash, declaredData, payload });
    sendJson(response, 200, { ...payload, auditId });
    return;
  }

  const imagePath = await saveDataUrl(body.imageDataUrl);
  console.log(`[${new Date().toISOString()}] codex oauth vehicle vision analyze ${imagePath}`);

  const pending = (async () => {
    const { result, raw } = await callCodexVision({ declaredData, imagePath });
    const ruled = applyVehicleDamageRules(result, declaredData);
    const payload = normalizePayload({
      provider: "codex-cli-oauth",
      model: DEFAULT_MODEL,
      sessionId: SESSION_ID,
      imagePath,
      cacheKey: shortCacheKey,
      imageHash: imageHash.slice(0, 16),
      analyzedAt: new Date().toISOString(),
      promptVersion: PROMPT_VERSION,
      elapsedMs: Date.now() - startedAt,
      cache: bypassCache ? "refresh" : "miss",
      decisionSource: "vehicle_damage_evidence_plus_rules",
      evidence: ruled.evidence,
      photo_validity: ruled.photo_validity,
      view_validation: ruled.view_validation,
      plate_validation: ruled.plate_validation,
      damage_assessment: ruled.damage_assessment,
      decision: ruled.decision,
      decision_table: ruled.decision_table,
      underwritingRules: ruled.underwritingRules,
      raw
    });
    await writeCache(cacheKey, payload);
    const auditId = await writeAuditLog({ cacheKey, imageHash, declaredData, payload });
    payload.auditId = auditId;
    return payload;
  })();

  inFlight.set(cacheKey, pending);
  let payload;
  try {
    payload = await pending;
  } finally {
    inFlight.delete(cacheKey);
  }
  sendJson(response, 200, payload);
}

async function handleYoloDamageScreen(request, response) {
  const startedAt = Date.now();
  const body = await readJsonBody(request);
  validateAnalyzeBody(body);

  const declaredData = {
    ...body.declaredData,
    requiredView: body.declaredData.requiredView || requiredViewForSlot(body.declaredData.slot)
  };
  const imageHash = imageHashFor(body.imageDataUrl);
  const imagePath = await saveDataUrl(body.imageDataUrl);
  console.log(`[${new Date().toISOString()}] local YOLO vehicle damage screen ${imagePath}`);

  const screening = await runYoloDamageModel({
    imagePath,
    modelPath: YOLO_MODEL_PATH,
    confidence: Number(body.yoloConfidence || YOLO_CONFIDENCE),
    imageSize: Number(body.yoloImageSize || YOLO_IMAGE_SIZE),
    sideCrops: ["left_side", "right_side", "side"].includes(declaredData.requiredView),
    plateOcr: ["front", "rear", "front_angle"].includes(declaredData.requiredView),
    expectedView: declaredData.requiredView,
    expectedPlate: declaredData.plateNumber || "",
    timeoutMs: YOLO_TIMEOUT_MS
  });

  if (!screening.ok) {
    throw new HttpError(503, screening.error || "YOLO damage model belum siap.");
  }

  const evidence = buildYoloVehicleEvidence(screening, declaredData);
  const ruled = applyVehicleDamageRules(evidence, declaredData);
  const payload = normalizePayload({
    provider: "local-yolo-ultralytics",
    model: screening.model,
    sessionId: SESSION_ID,
    imagePath,
    imageHash: imageHash.slice(0, 16),
    analyzedAt: new Date().toISOString(),
    promptVersion: PROMPT_VERSION,
    yoloVersion: VEHICLE_YOLO_VERSION,
    elapsedMs: Date.now() - startedAt,
    modelElapsedMs: screening.elapsedMs,
    cache: "none",
    decisionSource: "local_yolo_damage_screening_plus_rules",
    evidence: ruled.evidence,
    photo_validity: ruled.photo_validity,
    view_validation: ruled.view_validation,
    side_pair_validation: ruled.side_pair_validation,
    plate_validation: ruled.plate_validation,
    damage_assessment: ruled.damage_assessment,
    decision: ruled.decision,
    decision_table: ruled.decision_table,
    underwritingRules: {
      ...ruled.underwritingRules,
      mode: "local_yolo_damage_screening_plus_rules",
      flags: [...new Set([...(ruled.underwritingRules?.flags || []), "yolo_damage_screening"])]
    },
    yolo_damage_screening: evidence.yolo_damage_screening || screening
  });

  sendJson(response, 200, payload);
}

async function handleFastVehiclePhotoScreen(request, response, { plateOcrEnabled = false } = {}) {
  const startedAt = Date.now();
  const body = await readJsonBody(request);
  validateAnalyzeBody(body);

  const declaredData = {
    ...body.declaredData,
    requiredView: body.declaredData.requiredView || requiredViewForSlot(body.declaredData.slot)
  };
  const imageHash = imageHashFor(body.imageDataUrl);
  const imagePath = await saveDataUrl(body.imageDataUrl);
  console.log(`[${new Date().toISOString()}] fast vehicle photo screen ${imagePath}`);

  const requiredView = declaredData.requiredView;
  const plateRequired = requiredView === "front" || requiredView === "rear" || requiredView === "front_angle";
  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: plateOcrEnabled && plateRequired,
    expectedView: requiredView,
    expectedPlate: plateOcrEnabled ? (declaredData.plateNumber || "") : "",
    timeoutMs: fastScreenTimeoutMs()
  });

  const ruleDeclaredData = plateOcrEnabled
    ? declaredData
    : { ...declaredData, plateValidationDisabled: true };
  const ruled = applyFastVehicleScreenRules(screening, ruleDeclaredData);
  const payload = normalizePayload({
    provider: "local-fast-vehicle-screen",
    model: screening.model || "fast-view-ocr",
    sessionId: SESSION_ID,
    imagePath,
    imageHash: imageHash.slice(0, 16),
    analyzedAt: new Date().toISOString(),
    promptVersion: plateOcrEnabled ? "vehicle-fast-screen-v1-validity-angle-plate" : "vehicle-fast-screen-v1-validity-angle-no-ocr",
    fastScreenVersion: VEHICLE_FAST_SCREEN_VERSION,
    elapsedMs: Date.now() - startedAt,
    modelElapsedMs: screening.elapsedMs,
    cache: "none",
    decisionSource: plateOcrEnabled ? "fast_vehicle_photo_screen_ocr" : "fast_vehicle_photo_screen_no_ocr",
    plateOcrEnabled,
    evidence: ruled.evidence,
    photo_validity: ruled.photo_validity,
    view_validation: ruled.view_validation,
    side_pair_validation: ruled.side_pair_validation,
    plate_validation: ruled.plate_validation,
    decision: ruled.decision,
    decision_table: ruled.decision_table,
    underwritingRules: ruled.underwritingRules,
    fast_screening: screening
  });

  sendJson(response, 200, payload);
}

async function handleFastVehiclePhotoSetScreen(request, response, { plateOcrEnabled = false } = {}) {
  const startedAt = Date.now();
  const body = await readJsonBody(request);
  validateBatchAnalyzeBody(body);

  const photos = body.photos.map((photo, index) => ({
    fileId: photo.fileId || `photo_${index + 1}`,
    declaredData: {
      ...photo.declaredData,
      requiredView: photo.declaredData.requiredView || requiredViewForSlot(photo.declaredData.slot)
    },
    imageDataUrl: photo.imageDataUrl
  }));

  const savedPhotos = [];
  for (const photo of photos) {
    const imagePath = await saveDataUrl(photo.imageDataUrl);
    savedPhotos.push({
      ...photo,
      imagePath,
      imageHash: imageHashFor(photo.imageDataUrl).slice(0, 16)
    });
  }
  console.log(`[${new Date().toISOString()}] fast vehicle photo set screen ${savedPhotos.length} photos`);

  const photoResults = [];
  for (const photo of savedPhotos) {
    const requiredView = photo.declaredData.requiredView;
    const plateRequired = requiredView === "front" || requiredView === "rear" || requiredView === "front_angle";
    const screening = await runFastVehicleScreen({
      imagePath: photo.imagePath,
      plateOcr: plateOcrEnabled && plateRequired,
      expectedView: requiredView,
      expectedPlate: plateOcrEnabled ? (photo.declaredData.plateNumber || "") : "",
      timeoutMs: fastScreenTimeoutMs()
    });
    const ruleDeclaredData = plateOcrEnabled
      ? photo.declaredData
      : { ...photo.declaredData, plateValidationDisabled: true };
    const ruled = applyFastVehicleScreenRules(screening, ruleDeclaredData);
    photoResults.push(normalizePayload({
      provider: "local-fast-vehicle-screen",
      model: screening.model || "fast-view-ocr",
      sessionId: SESSION_ID,
      fileId: photo.fileId,
      imagePath: photo.imagePath,
      imageHash: photo.imageHash,
      analyzedAt: new Date().toISOString(),
      promptVersion: plateOcrEnabled ? "vehicle-fast-screen-v1-validity-angle-plate-set" : "vehicle-fast-screen-v1-validity-angle-no-ocr-set",
      fastScreenVersion: VEHICLE_FAST_SCREEN_VERSION,
      elapsedMs: Date.now() - startedAt,
      modelElapsedMs: screening.elapsedMs,
      cache: "none",
      decisionSource: plateOcrEnabled ? "fast_vehicle_photo_set_screen_ocr" : "fast_vehicle_photo_set_screen_no_ocr",
      plateOcrEnabled,
      evidence: ruled.evidence,
      photo_validity: ruled.photo_validity,
      view_validation: ruled.view_validation,
      side_pair_validation: ruled.side_pair_validation,
      plate_validation: ruled.plate_validation,
      decision: ruled.decision,
      decision_table: ruled.decision_table,
      underwritingRules: ruled.underwritingRules,
      fast_screening: screening
    }));
  }

  const setResult = applyFastVehiclePhotoSetValidation(photoResults, { requiredSlots: body.requiredSlots });
  const payload = normalizePayload({
    provider: "local-fast-vehicle-screen",
    model: "fast-view-ocr",
    sessionId: SESSION_ID,
    analyzedAt: new Date().toISOString(),
    promptVersion: plateOcrEnabled ? "vehicle-fast-screen-v1-validity-angle-plate-set" : "vehicle-fast-screen-v1-validity-angle-no-ocr-set",
    fastScreenVersion: VEHICLE_FAST_SCREEN_VERSION,
    elapsedMs: Date.now() - startedAt,
    modelElapsedMs: photoResults.reduce((total, photo) => total + Number(photo.modelElapsedMs || 0), 0),
    cache: "none",
    decisionSource: plateOcrEnabled ? "fast_vehicle_photo_set_screen_ocr" : "fast_vehicle_photo_set_screen_no_ocr",
    plateOcrEnabled,
    photos: setResult.photos,
    set_validation: setResult.set_validation,
    decision: setResult.decision,
    underwritingRules: {
      applied: true,
      mode: "fast_vehicle_photo_set_screen",
      finalRecommendation: setResult.decision.result,
      flags: setResult.decision.blocking ? ["retake_required"] : []
    }
  });

  sendJson(response, 200, payload);
}

async function handleAnalyzeBatch(request, response) {
  const startedAt = Date.now();
  const body = await readJsonBody(request);
  validateBatchAnalyzeBody(body);

  const photos = body.photos.map((photo, index) => ({
    fileId: photo.fileId || `photo_${index + 1}`,
    declaredData: {
      ...photo.declaredData,
      requiredView: photo.declaredData.requiredView || requiredViewForSlot(photo.declaredData.slot)
    },
    imageDataUrl: photo.imageDataUrl
  }));

  const cacheKey = batchCacheKeyFor({ photos });
  const shortCacheKey = cacheKey.slice(0, 12);
  const bypassCache = Boolean(body.forceRefresh);
  const cached = bypassCache ? null : await readCache(cacheKey);
  if (cached) {
    sendJson(response, 200, normalizePayload({
      ...cached,
      cache: "hit",
      cacheKey: shortCacheKey,
      elapsedMs: Date.now() - startedAt
    }));
    return;
  }

  if (!bypassCache && inFlight.has(cacheKey)) {
    const sharedPayload = await inFlight.get(cacheKey);
    sendJson(response, 200, normalizePayload({
      ...sharedPayload,
      cache: "shared",
      cacheKey: shortCacheKey,
      elapsedMs: Date.now() - startedAt
    }));
    return;
  }

  const savedPhotos = [];
  for (const photo of photos) {
    const imagePath = await saveDataUrl(photo.imageDataUrl);
    savedPhotos.push({
      ...photo,
      imagePath,
      imageHash: imageHashFor(photo.imageDataUrl).slice(0, 16)
    });
  }
  console.log(`[${new Date().toISOString()}] codex oauth vehicle vision batch analyze ${savedPhotos.length} photos`);

  const pending = (async () => {
    const { result, raw } = await callCodexVisionBatch({ photos: savedPhotos });
    const resultPhotos = Array.isArray(result?.photos) ? result.photos : [];
    const photoResults = savedPhotos.map((photo, index) => {
      const aiResult = resultPhotos.find((item) => item.file_id === photo.fileId) || resultPhotos[index] || {};
      const ruled = applyVehicleDamageRules(aiResult, photo.declaredData);
      return normalizePayload({
        provider: "codex-cli-oauth",
        model: DEFAULT_MODEL,
        sessionId: SESSION_ID,
        fileId: photo.fileId,
        imagePath: photo.imagePath,
        cacheKey: shortCacheKey,
        imageHash: photo.imageHash,
        analyzedAt: new Date().toISOString(),
        promptVersion: PROMPT_VERSION,
        elapsedMs: Date.now() - startedAt,
        cache: bypassCache ? "refresh" : "miss",
        decisionSource: "vehicle_damage_evidence_plus_rules_batch",
        evidence: ruled.evidence,
        photo_validity: ruled.photo_validity,
        view_validation: ruled.view_validation,
        plate_validation: ruled.plate_validation,
        damage_assessment: ruled.damage_assessment,
        decision: ruled.decision,
        decision_table: ruled.decision_table,
        underwritingRules: ruled.underwritingRules
      });
    });

    const payload = normalizePayload({
      provider: "codex-cli-oauth",
      model: DEFAULT_MODEL,
      sessionId: SESSION_ID,
      cacheKey: shortCacheKey,
      analyzedAt: new Date().toISOString(),
      promptVersion: PROMPT_VERSION,
      elapsedMs: Date.now() - startedAt,
      cache: bypassCache ? "refresh" : "miss",
      decisionSource: "vehicle_damage_evidence_plus_rules_batch",
      photos: photoResults,
      raw
    });
    await writeCache(cacheKey, payload);
    return payload;
  })();

  inFlight.set(cacheKey, pending);
  let payload;
  try {
    payload = await pending;
  } finally {
    inFlight.delete(cacheKey);
  }
  sendJson(response, 200, payload);
}

async function handleClearCache(response) {
  await rm(CACHE_DIR, { recursive: true, force: true });
  sendJson(response, 200, { ok: true, cache: "cleared" });
}

async function handleCacheStats(response) {
  let count = 0;
  let bytes = 0;
  if (existsSync(CACHE_DIR)) {
    const { readdir, stat } = await import("node:fs/promises");
    const names = await readdir(CACHE_DIR);
    for (const name of names) {
      if (!name.endsWith(".json")) continue;
      count += 1;
      bytes += (await stat(join(CACHE_DIR, name))).size;
    }
  }
  let auditCount = 0;
  let auditBytes = 0;
  if (existsSync(AUDIT_DIR)) {
    const { readdir, stat } = await import("node:fs/promises");
    const names = await readdir(AUDIT_DIR);
    for (const name of names) {
      if (!name.endsWith(".json")) continue;
      auditCount += 1;
      auditBytes += (await stat(join(AUDIT_DIR, name))).size;
    }
  }
  sendJson(response, 200, {
    ok: true,
    count,
    bytes,
    auditCount,
    auditBytes,
    inFlight: inFlight.size,
    promptVersion: PROMPT_VERSION
  });
}

const server = createServer(async (request, response) => {
  try {
    if (request.method === "OPTIONS") {
      sendJson(response, 200, { ok: true });
      return;
    }

    const url = new URL(request.url || "/", `http://${request.headers.host || "127.0.0.1"}`);
    if (request.method === "GET" && url.pathname === "/health") {
      sendJson(response, 200, {
        ok: true,
        service: "openclaw-codex-vehicle-vision",
        port: PORT,
        provider: "codex-cli-oauth",
        model: DEFAULT_MODEL,
        requiresApiKey: false,
        sessionId: SESSION_ID,
        promptVersion: PROMPT_VERSION,
        yolo: {
          version: VEHICLE_YOLO_VERSION,
          endpoint: "/screen-vehicle-damage-yolo",
          fastEndpoint: "/screen-vehicle-photo-fast",
          fastOcrEndpoint: "/screen-vehicle-photo-fast-ocr",
          fastSetEndpoint: "/screen-vehicle-photo-set-fast",
          fastSetOcrEndpoint: "/screen-vehicle-photo-set-fast-ocr",
          fastVersion: VEHICLE_FAST_SCREEN_VERSION,
          fastTimeoutMs: fastScreenTimeoutMs(),
          modelPath: YOLO_MODEL_PATH,
          modelAvailable: existsSync(YOLO_MODEL_PATH),
          confidence: YOLO_CONFIDENCE,
          imageSize: YOLO_IMAGE_SIZE
        },
        inFlight: inFlight.size
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/analyze-vehicle-photo") {
      await handleAnalyze(request, response);
      return;
    }

    if (request.method === "POST" && url.pathname === "/screen-vehicle-damage-yolo") {
      await handleYoloDamageScreen(request, response);
      return;
    }
    if (request.method === "POST" && url.pathname === "/screen-vehicle-photo-fast") {
      await handleFastVehiclePhotoScreen(request, response, { plateOcrEnabled: false });
      return;
    }
    if (request.method === "POST" && url.pathname === "/screen-vehicle-photo-fast-ocr") {
      await handleFastVehiclePhotoScreen(request, response, { plateOcrEnabled: true });
      return;
    }
    if (request.method === "POST" && url.pathname === "/screen-vehicle-photo-set-fast") {
      await handleFastVehiclePhotoSetScreen(request, response, { plateOcrEnabled: false });
      return;
    }
    if (request.method === "POST" && url.pathname === "/screen-vehicle-photo-set-fast-ocr") {
      await handleFastVehiclePhotoSetScreen(request, response, { plateOcrEnabled: true });
      return;
    }

    if (request.method === "POST" && url.pathname === "/analyze-vehicle-photos") {
      await handleAnalyzeBatch(request, response);
      return;
    }

    if (request.method === "POST" && url.pathname === "/cache/clear") {
      await handleClearCache(response);
      return;
    }

    if (request.method === "GET" && url.pathname === "/cache/stats") {
      await handleCacheStats(response);
      return;
    }

    sendJson(response, 404, {
      ok: false,
      message: "Endpoint tidak ditemukan. Gunakan POST /screen-vehicle-photo-fast, POST /screen-vehicle-photo-fast-ocr, POST /screen-vehicle-photo-set-fast, POST /screen-vehicle-photo-set-fast-ocr, POST /screen-vehicle-damage-yolo, POST /analyze-vehicle-photo, POST /analyze-vehicle-photos, atau GET /health."
    });
  } catch (error) {
    sendJson(response, error.statusCode || 500, {
      ok: false,
      message: error.message || "Analisis kendaraan gagal."
    });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`OpenClaw/Codex vehicle vision service ready on http://127.0.0.1:${PORT}`);
  prewarmFastVehicleScreenWorker();
});
