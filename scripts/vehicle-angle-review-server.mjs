import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { opendir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { imageSize } from "image-size";

const __dirname = dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = resolve(__dirname, "..");
const DEFAULT_DATA_ROOT = process.env.VEHICLE_DATA_ROOT || join(WORKSPACE_ROOT, "data");
const DEFAULT_OUTPUT_DIR = join(WORKSPACE_ROOT, "output");
const DEFAULT_PORT = 18910;
const DEFAULT_PYTHON = process.env.VEHICLE_PYTHON || "python";
const VEHICLE_PHOTO_GUARD_SCRIPT = join(__dirname, "vehicle-photo-intake-guard.py");
const REVIEW_LABELS = new Set(["front", "rear", "side", "invalid"]);
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".bmp"]);
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };
const PLATE_OCR_LABELS = new Set(["front", "rear"]);
const DOCUMENT_FILE_NAME_PATTERNS = [
  /\b(ktp|stnk|sim|npwp|bpkb|kk|identitas|identity|dokumen|document|polis)\b/,
  /\bkartu\s+keluarga\b/,
  /\bid\s+card\b/,
  /\bdata\s+kendaraan\b/,
  /\bfaktur(?:\s+(?:kendaraan|mobil))?\b/,
  /\b(?:harga\s+(?:otr|pasaran)|otr\s+kendaraan|harga.*(?:kendaraan|mobil))\b/,
  /\b(?:srt|surat|bukti)\s+.*(?:penyerahan|kendaraan|mobil)\b/,
  /\bpenyerahan\s+(?:kendaraan|mobil)\b/,
  /\bpersetujuan\b/,
  /\b(?:perubahan\s+tsi|tsi)\b/
];
const VEHICLE_DETAIL_FILE_NAME_PATTERNS = [
  /\bkabin\b/,
  /\bdashboard\b/,
  /\bspeedo\s*meter\b/,
  /\bspeedometer\b/,
  /\b(?:no|nomor)\s+rangka\b/,
  /\bvin\b/,
  /\bblok\s+mesin\b/,
  /\bkap\s+mesin\b/,
  /\bhead\s+unit\b/,
  /\b(?:accessories|accesories|aksesoris|accessoris|tambahan)\b/
];
const INDONESIAN_PLATE_REGIONS = new Set([
  "A", "B", "D", "E", "F", "T", "Z", "H", "K", "R", "G", "L", "M", "N", "P", "S", "W",
  "AA", "AB", "AD", "AE", "AG", "BA", "BB", "BD", "BE", "BG", "BH", "BK", "BL", "BM", "BN", "BP",
  "DA", "DB", "DC", "DD", "DE", "DG", "DH", "DK", "DL", "DM", "DN", "DR", "DS", "DT", "DW", "EA", "EB", "ED",
  "KB", "KH", "KT", "KU", "PA", "PB"
]);
const fortCyberWorkers = new Map();
const plateOcrWorkers = new Map();

export function isVehicleImageFile(filePath = "") {
  return IMAGE_EXTENSIONS.has(extname(String(filePath)).toLowerCase());
}

export function normalizeReviewLabel(label = "") {
  const normalized = String(label || "").trim().toLowerCase();
  return REVIEW_LABELS.has(normalized) ? normalized : "";
}

export function normalizeFortCyberAngleClassForSlot(angleClass = "", proposedLabel = "") {
  const normalized = String(angleClass || "").trim().toLowerCase();
  const swappedDirections = {
    front_left: "front_right",
    front_right: "front_left",
    back_left: "back_right",
    back_right: "back_left",
    left: "right",
    right: "left"
  };
  const detail = swappedDirections[normalized] || normalized;
  const category = String(proposedLabel || "").trim().toLowerCase();
  if (category === "front" && !["front", "front_left", "front_right"].includes(detail)) return "front";
  if (category === "rear" && !["back", "back_left", "back_right"].includes(detail)) return "back";
  if (category === "side" && !["left", "right"].includes(detail)) return "side";
  return detail;
}

export function buildManifestRecord(filePath, dataRoot = dirname(filePath), dimensions = {}) {
  const absolutePath = resolve(filePath);
  const relativePath = relative(resolve(dataRoot), absolutePath);
  const parts = relativePath && !relativePath.startsWith("..") ? relativePath.split(/[\\/]+/) : [];
  return {
    file_path: absolutePath,
    file_name: basename(absolutePath),
    vehicle_group: parts.length > 1 ? parts[0] : basename(dirname(absolutePath)),
    image_width: Number(dimensions.width || 0),
    image_height: Number(dimensions.height || 0),
    proposed_label: "",
    label_status: "needs_review"
  };
}

export function normalizeUploadFileName(fileName = "") {
  const baseName = basename(String(fileName || "")).replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim();
  return isVehicleImageFile(baseName) ? baseName : "";
}

export function buildUploadedImageRecord(filePath, dimensions = {}) {
  const record = buildManifestRecord(filePath, dirname(filePath), dimensions);
  return {
    ...record,
    vehicle_group: "Uploaded"
  };
}

export function shouldRunPlateOcrForRecord(record = {}) {
  if (record.vehicle_photo_status === "rejected") return false;
  return PLATE_OCR_LABELS.has(String(record.proposed_label || "").trim().toLowerCase());
}

export function detectDocumentLikeFileName(fileName = "") {
  const normalized = normalizeIntakeFileName(fileName);
  return DOCUMENT_FILE_NAME_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function detectVehicleDetailLikeFileName(fileName = "") {
  const normalized = normalizeIntakeFileName(fileName);
  return VEHICLE_DETAIL_FILE_NAME_PATTERNS.some((pattern) => pattern.test(normalized));
}

function normalizeIntakeFileName(fileName = "") {
  return basename(String(fileName || ""))
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function applyVehiclePhotoGuardResult(record = {}, guardResult = {}) {
  const accepted = guardResult.accepted !== false;
  if (accepted) {
    return {
      ...record,
      vehicle_photo_status: "accepted",
      vehicle_photo_type: guardResult.detected_type || "vehicle",
      vehicle_photo_confidence: guardResult.confidence ?? "",
      vehicle_photo_evidence: guardResult.evidence || ""
    };
  }

  const detectedType = guardResult.detected_type || "non_vehicle";
  return {
    ...record,
    proposed_label: "invalid",
    fort_cyber_angle_degrees: "",
    fort_cyber_angle_class: detectedType,
    fort_cyber_slot_angle_class: detectedType,
    fort_cyber_class_confidence: guardResult.confidence ?? "",
    fort_cyber_elapsed_ms: guardResult.elapsed_ms ?? "",
    vehicle_photo_status: "rejected",
    vehicle_photo_type: detectedType,
    vehicle_photo_confidence: guardResult.confidence ?? "",
    vehicle_photo_evidence: guardResult.evidence || "bukan foto kendaraan",
    plate_ocr_status: "skipped",
    plate_ocr_engine: "paddleocr",
    plate_number: "",
    plate_ocr_error: "OCR dilewati: bukan foto kendaraan"
  };
}

export function normalizeIndonesianPlateText(value = "") {
  const rawText = String(value || "");
  if (looksLikeNonPlateOverlay(rawText)) return "";
  const compact = rawText.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!compact || looksLikeDateWatermark(compact)) return "";

  for (let prefixLength = Math.min(2, compact.length); prefixLength >= 1; prefixLength -= 1) {
    const rawPrefix = compact.slice(0, prefixLength);
    const prefix = normalizePlateLetters(rawPrefix);
    if (!INDONESIAN_PLATE_REGIONS.has(prefix)) continue;
    if (!hasPlausiblePlatePrefixEvidence(rawPrefix, prefix)) continue;
    const remaining = compact.slice(prefixLength);
    for (let digitLength = Math.min(4, remaining.length); digitLength >= 1; digitLength -= 1) {
      const rawDigitPart = remaining.slice(0, digitLength);
      const digitPart = normalizePlateDigits(rawDigitPart);
      const suffixRaw = remaining.slice(digitLength);
      if (!/^[0-9]{1,4}$/.test(digitPart)) continue;
      if (!hasPlausiblePlateDigitEvidence(rawDigitPart)) continue;
      if (suffixRaw.length > 3) continue;
      const suffix = normalizePlateLetters(suffixRaw);
      if (suffix && !/^[A-Z]{1,3}$/.test(suffix)) continue;
      return `${prefix} ${digitPart}${suffix ? ` ${suffix}` : ""}`;
    }
  }
  return "";
}

export function extractIndonesianPlateNumber(lines = []) {
  const items = normalizeOcrLineItems(lines);
  const candidates = [];
  for (const item of expandOcrCandidateTexts(items)) {
    const normalized = normalizeIndonesianPlateText(item.text);
    if (normalized) {
      candidates.push({
        normalized,
        source_text: item.source_text || item.text,
        confidence: Number.isFinite(Number(item.confidence)) ? Number(item.confidence) : null,
        score: scorePlateCandidate(normalized, item)
      });
      continue;
    }
    const missingPrefix = normalizePlateTextMissingRegion(item.text);
    if (!missingPrefix) continue;
    candidates.push({
      normalized: missingPrefix,
      source_text: item.source_text || item.text,
      confidence: Number.isFinite(Number(item.confidence)) ? Number(item.confidence) : null,
      score: scoreMissingRegionPlateCandidate(missingPrefix, item)
    });
  }
  candidates.sort((left, right) => right.score - left.score);
  const best = candidates[0];
  if (!best) {
    return { status: "not_found", normalized: "", source_text: "", confidence: null, candidates: [] };
  }
  return {
    status: isStrongPlateCandidate(best) ? "found" : "needs_review",
    normalized: best.normalized,
    source_text: best.source_text,
    confidence: best.confidence,
    candidates: candidates.slice(0, 5).map(({ normalized, source_text, confidence, score }) => ({ normalized, source_text, confidence, score }))
  };
}

function normalizePlateTextMissingRegion(value = "") {
  const rawText = String(value || "");
  if (looksLikeNonPlateOverlay(rawText)) return "";
  const compact = rawText.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!compact || looksLikeDateWatermark(compact)) return "";

  for (let digitLength = Math.min(4, compact.length - 1); digitLength >= 3; digitLength -= 1) {
    const rawDigitPart = compact.slice(0, digitLength);
    const digitPart = normalizePlateDigits(rawDigitPart);
    const suffixRaw = compact.slice(digitLength);
    if (!/^[0-9]{3,4}$/.test(digitPart)) continue;
    if (!hasPlausiblePlateDigitEvidence(rawDigitPart)) continue;
    if (suffixRaw.length < 1 || suffixRaw.length > 3) continue;
    const suffix = normalizePlateLetters(suffixRaw);
    if (!/^[A-Z]{1,3}$/.test(suffix)) continue;
    return `${digitPart} ${suffix}`;
  }
  return "";
}

function normalizePlateLetters(value = "") {
  return String(value || "")
    .toUpperCase()
    .replace(/0/g, "O")
    .replace(/1/g, "I")
    .replace(/2/g, "Z")
    .replace(/4/g, "A")
    .replace(/5/g, "S")
    .replace(/6/g, "G")
    .replace(/8/g, "B");
}

function normalizePlateDigits(value = "") {
  return String(value || "")
    .toUpperCase()
    .replace(/O/g, "0")
    .replace(/Q/g, "0")
    .replace(/D/g, "0")
    .replace(/I/g, "1")
    .replace(/L/g, "1")
    .replace(/Z/g, "2")
    .replace(/S/g, "5")
    .replace(/G/g, "6")
    .replace(/B/g, "8");
}

function looksLikeDateWatermark(value = "") {
  const text = String(value || "").toUpperCase();
  return /^20[0-9]{2}([01][0-9])?([0-3][0-9])?$/.test(text) || /(JAN|FEB|MAR|APR|MEI|MAY|JUN|JUL|AUG|AGU|SEP|OCT|OKT|NOV|DEC|DES)/.test(text);
}

function looksLikeNonPlateOverlay(value = "") {
  const text = String(value || "").toUpperCase();
  if (/[°º]/.test(text)) return true;
  if (/[+-]?\d{1,3}\.\d{3,}/.test(text)) return true;
  if (/\b(JALAN|JL|KELURAHAN|KECAMATAN|KABUPATEN|PROVINSI|LAMPUNG|GPS|LAT|LONG|WIB)\b/.test(text)) return true;
  if (/\b[0-9]{1,2}\s*(JAN|FEB|MAR|APR|MEI|MAY|JUN|JUL|AUG|AGU|SEP|OCT|OKT|NOV|DEC|DES)\b/.test(text)) return true;
  return false;
}

function hasPlausiblePlatePrefixEvidence(rawPrefix = "", normalizedPrefix = "") {
  const text = String(rawPrefix || "").toUpperCase();
  if (/[A-Z]/.test(text)) return true;
  return text === "8" && normalizedPrefix === "B";
}

function hasPlausiblePlateDigitEvidence(rawDigitPart = "") {
  return /[0-9]/.test(String(rawDigitPart || ""));
}

function normalizeOcrLineItems(lines = []) {
  const source = Array.isArray(lines) ? lines : [];
  return source.map((item) => {
    if (typeof item === "string") return { text: item, source_text: item, confidence: null };
    return {
      text: String(item?.text || item?.source_text || ""),
      source_text: String(item?.source_text || item?.text || ""),
      confidence: item?.confidence ?? item?.score ?? null,
      box: item?.box || null
    };
  }).filter((item) => item.text.trim());
}

function expandOcrCandidateTexts(items = []) {
  const expanded = [];
  for (const item of items) {
    expanded.push(item);
  }
  const joined = items.map((item) => item.text).join(" ");
  if (joined.trim()) expanded.push({ text: joined, source_text: joined, confidence: null });
  const compactJoined = items.map((item) => item.text).join("");
  if (compactJoined.trim() && compactJoined !== joined) expanded.push({ text: compactJoined, source_text: compactJoined, confidence: null });
  for (let index = 0; index < items.length - 1; index += 1) {
    const pair = [items[index], items[index + 1]];
    if (!shouldJoinOcrItems(pair)) continue;
    expanded.push({
      text: pair.map((item) => item.text).join(" "),
      source_text: pair.map((item) => item.source_text || item.text).join(" "),
      confidence: maxConfidence(pair)
    });
  }
  for (let index = 0; index < items.length - 2; index += 1) {
    const triple = [items[index], items[index + 1], items[index + 2]];
    if (!shouldJoinOcrItems(triple)) continue;
    expanded.push({
      text: triple.map((item) => item.text).join(" "),
      source_text: triple.map((item) => item.source_text || item.text).join(" "),
      confidence: maxConfidence(triple)
    });
  }
  const regionItems = items.filter((item) => {
    const normalized = normalizePlateLetters(String(item.text || "").replace(/[^A-Z0-9]/gi, ""));
    return normalized.length >= 1 && normalized.length <= 2 && INDONESIAN_PLATE_REGIONS.has(normalized);
  });
  const numberItems = items.filter((item) => {
    const normalized = String(item.text || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    return /^[A-Z0-9]{1,4}[A-Z0-9]{1,3}$/.test(normalized) && /[0-9OQDISGBZL]{2,4}/.test(normalized);
  });
  for (const region of regionItems) {
    for (const number of numberItems) {
      if (!canJoinRegionWithPlateNumber(region, number)) continue;
      const combined = `${region.text} ${number.text}`;
      expanded.push({
        text: combined,
        source_text: combined,
        confidence: Math.max(Number(region.confidence || 0), Number(number.confidence || 0)) || null
      });
    }
  }
  return expanded;
}

function shouldJoinOcrItems(items = []) {
  if (items.length < 2) return true;
  const [first, second] = items;
  if (isRegionOnlyOcrItem(first) && normalizePlateTextMissingRegion(second.text)) {
    return canJoinRegionWithPlateNumber(first, second);
  }
  if (items.length >= 3 && isRegionOnlyOcrItem(first)) {
    const rest = items.slice(1).map((item) => item.text).join(" ");
    if (normalizePlateTextMissingRegion(rest)) return canJoinRegionWithPlateNumber(first, items[1]);
  }
  return true;
}

function isRegionOnlyOcrItem(item = {}) {
  const normalized = normalizePlateLetters(String(item.text || "").replace(/[^A-Z0-9]/gi, ""));
  return normalized.length >= 1 && normalized.length <= 2 && INDONESIAN_PLATE_REGIONS.has(normalized);
}

function canJoinRegionWithPlateNumber(region = {}, number = {}) {
  if (!normalizePlateTextMissingRegion(number.text)) return true;
  const regionBox = getBoxMetrics(region.box);
  const numberBox = getBoxMetrics(number.box);
  if (!regionBox || !numberBox) return true;

  const verticalDistance = Math.abs(regionBox.centerY - numberBox.centerY);
  const maxVerticalDistance = Math.max(90, numberBox.height * 0.55, regionBox.height * 1.1);
  if (verticalDistance > maxVerticalDistance) return false;

  const leftTolerance = Math.max(45, numberBox.width * 0.12);
  if (regionBox.centerX > numberBox.centerX) return false;
  if (regionBox.minX > numberBox.minX + leftTolerance) return false;

  return true;
}

function getBoxMetrics(box) {
  if (!Array.isArray(box) || box.length === 0) return null;
  const points = box
    .map((point) => Array.isArray(point) ? point : null)
    .filter((point) => point && Number.isFinite(Number(point[0])) && Number.isFinite(Number(point[1])))
    .map((point) => ({ x: Number(point[0]), y: Number(point[1]) }));
  if (!points.length) return null;
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return {
    minX,
    maxX,
    minY,
    maxY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY)
  };
}

function maxConfidence(items = []) {
  const values = items.map((item) => Number(item.confidence)).filter(Number.isFinite);
  return values.length ? Math.max(...values) : null;
}

function scorePlateCandidate(normalized, item = {}) {
  const compact = normalized.replace(/\s/g, "");
  const parts = compact.match(/^([A-Z]{1,2})([0-9]{1,4})([A-Z]{0,3})$/);
  if (!parts) return 0;
  const suffix = parts[3] || "";
  const confidence = Number.isFinite(Number(item.confidence)) ? Number(item.confidence) : 0.5;
  let score = confidence;
  score += INDONESIAN_PLATE_REGIONS.has(parts[1]) ? 1 : 0;
  score += parts[2].length >= 3 ? 0.5 : 0;
  score += suffix.length >= 1 ? 0.35 : 0;
  score += suffix.length >= 1 && suffix.length <= 3 ? 0.15 : 0;
  if (parts[2].length < 3) score -= 0.6;
  if (!suffix) score -= 0.4;
  if (looksLikeDateWatermark(item.text)) score -= 2;
  if (looksLikeNonPlateOverlay(item.source_text || item.text)) score -= 3;
  return Math.round(score * 1000) / 1000;
}

function scoreMissingRegionPlateCandidate(normalized, item = {}) {
  const compact = String(normalized || "").replace(/\s/g, "");
  const parts = compact.match(/^([0-9]{3,4})([A-Z]{1,3})$/);
  if (!parts) return 0;
  const confidence = Number.isFinite(Number(item.confidence)) ? Number(item.confidence) : 0.5;
  let score = confidence;
  score += parts[1].length >= 3 ? 0.35 : 0;
  score += parts[2].length >= 1 ? 0.2 : 0;
  if (looksLikeDateWatermark(item.text)) score -= 2;
  if (looksLikeNonPlateOverlay(item.source_text || item.text)) score -= 3;
  return Math.round(score * 1000) / 1000;
}

function isStrongPlateCandidate(candidate = {}) {
  const compact = String(candidate.normalized || "").replace(/\s/g, "");
  const parts = compact.match(/^([A-Z]{1,2})([0-9]{1,4})([A-Z]{0,3})$/);
  if (!parts) return false;
  const digits = parts[2] || "";
  const suffix = parts[3] || "";
  if (digits.length < 3) return false;
  if (!suffix) return false;
  const confidence = Number(candidate.confidence);
  if (Number.isFinite(confidence) && confidence < 0.8) return false;
  if (looksLikeNonPlateOverlay(candidate.source_text || "")) return false;
  return true;
}

export function mergePredictionRecords(records = [], predictions = []) {
  const list = Array.isArray(predictions) ? predictions : predictions?.results || [];
  const byPath = new Map(list.filter(Boolean).map((item) => [pathKey(item.file_path), item]));
  return records.map((record) => {
    const prediction = byPath.get(pathKey(record.file_path));
    if (!prediction) return { ...record };
    return {
      ...record,
      proposed_label: prediction.proposed_label || record.proposed_label || "",
      fort_cyber_angle_degrees: prediction.angle_degrees ?? record.fort_cyber_angle_degrees ?? "",
      fort_cyber_angle_class: prediction.model_angle_class || record.fort_cyber_angle_class || "",
      fort_cyber_slot_angle_class: normalizeFortCyberAngleClassForSlot(
        prediction.model_angle_class || record.fort_cyber_angle_class || record.fort_cyber_slot_angle_class || "",
        prediction.proposed_label || record.proposed_label || ""
      ),
      fort_cyber_class_confidence: prediction.model_angle_class_confidence ?? record.fort_cyber_class_confidence ?? "",
      fort_cyber_elapsed_ms: prediction.elapsed_ms ?? prediction.fort_cyber_elapsed_ms ?? record.fort_cyber_elapsed_ms ?? "",
      plate_ocr_status: record.plate_ocr_status || "",
      plate_number: record.plate_number || "",
      label_status: record.label_status || "needs_review"
    };
  });
}

export function applyReviewLabel(records = [], index, label) {
  const reviewLabel = normalizeReviewLabel(label);
  if (!reviewLabel) throw new Error(`Label tidak dikenal: ${label}`);
  const numericIndex = Number(index);
  if (!Number.isInteger(numericIndex) || numericIndex < 0 || numericIndex >= records.length) {
    throw new Error(`Index foto tidak valid: ${index}`);
  }
  return records.map((record, recordIndex) => {
    if (recordIndex !== numericIndex) return { ...record };
    return {
      ...record,
      review_label: reviewLabel,
      label_status: "confirmed",
      reviewed_at: new Date().toISOString()
    };
  });
}

export function recordsToCsv(records = []) {
  const columns = [
    "file_path",
    "file_name",
    "vehicle_group",
    "image_width",
    "image_height",
    "proposed_label",
    "review_label",
    "label_status",
    "fort_cyber_angle_degrees",
    "fort_cyber_angle_class",
    "fort_cyber_slot_angle_class",
    "fort_cyber_class_confidence",
    "fort_cyber_elapsed_ms",
    "vehicle_photo_status",
    "vehicle_photo_type",
    "vehicle_photo_confidence",
    "vehicle_photo_evidence",
    "plate_ocr_status",
    "plate_number",
    "plate_ocr_engine",
    "plate_ocr_elapsed_ms",
    "plate_ocr_raw_text",
    "reviewed_at"
  ];
  const rows = [columns.join(",")];
  for (const record of records) {
    rows.push(columns.map((column) => csvCell(record?.[column] ?? "")).join(","));
  }
  return `${rows.join("\n")}\n`;
}

export async function createVehicleAngleReviewServer(options = {}) {
  const port = Number(options.port || DEFAULT_PORT);
  const outputDir = resolve(options.outputDir || DEFAULT_OUTPUT_DIR);
  mkdirSync(outputDir, { recursive: true });

  let records = await loadInitialRecords(options);
  const html = buildReviewHtml();
  writeFileSync(join(outputDir, "vehicle-angle-label-review.html"), html, "utf8");
  writeReviewOutputs(records, outputDir);

  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", `http://${request.headers.host || "127.0.0.1"}`);
      if (request.method === "GET" && url.pathname === "/") {
        return send(response, 200, html, { "content-type": "text/html; charset=utf-8" });
      }
      if (request.method === "GET" && url.pathname === "/api/state") {
        return sendJson(response, {
          records: records.map(publicRecord),
          summary: summarizeRecords(records),
          output: {
            json: join(outputDir, "vehicle-angle-reviewed-labels.json"),
            csv: join(outputDir, "vehicle-angle-reviewed-labels.csv")
          }
        });
      }
      if (request.method === "GET" && url.pathname === "/api/image") {
        return streamImage(response, records, url.searchParams.get("index"));
      }
      if (request.method === "GET" && url.pathname === "/api/ocr") {
        const index = Number(url.searchParams.get("index"));
        if (!Number.isInteger(index) || index < 0 || index >= records.length) throw new Error(`Index foto tidak valid: ${url.searchParams.get("index")}`);
        return sendJson(response, { record: publicRecord(records[index], index) });
      }
      if (request.method === "GET" && url.pathname === "/api/export.csv") {
        return send(response, 200, recordsToCsv(records), { "content-type": "text/csv; charset=utf-8" });
      }
      if (request.method === "POST" && url.pathname === "/api/label") {
        const body = await readJsonBody(request);
        records = applyReviewLabel(records, body.index, body.label);
        writeReviewOutputs(records, outputDir);
        return sendJson(response, { record: publicRecord(records[Number(body.index)], Number(body.index)), summary: summarizeRecords(records) });
      }
      if (request.method === "POST" && url.pathname === "/api/predict") {
        const body = await readJsonBody(request);
        const index = Number(body.index);
        if (!Number.isInteger(index) || index < 0 || index >= records.length) throw new Error(`Index foto tidak valid: ${body.index}`);
        const guardResult = await inspectVehiclePhoto(records[index], options);
        if (guardResult.accepted === false) {
          records[index] = applyVehiclePhotoGuardResult(records[index], guardResult);
          writeReviewOutputs(records, outputDir);
          return sendJson(response, { record: publicRecord(records[index], index), prediction: null, summary: summarizeRecords(records) });
        }
        const prediction = await runFortCyberPrediction(records[index].file_path, options);
        records = mergePredictionRecords(records, [prediction]);
        writeReviewOutputs(records, outputDir);
        return sendJson(response, { record: publicRecord(records[index], index), prediction, summary: summarizeRecords(records) });
      }
      if (request.method === "POST" && url.pathname === "/api/upload") {
        const uploadedRecord = await saveUploadedImage(request, outputDir);
        const guardResult = await inspectVehiclePhoto(uploadedRecord, options);
        if (guardResult.accepted === false) {
          records = [...records, applyVehiclePhotoGuardResult(uploadedRecord, guardResult)];
          writeReviewOutputs(records, outputDir);
          const index = records.length - 1;
          return sendJson(response, { record: publicRecord(records[index], index), prediction: null, summary: summarizeRecords(records) });
        }
        records = [...records, applyVehiclePhotoGuardResult(uploadedRecord, guardResult)];
        const prediction = await runFortCyberPrediction(uploadedRecord.file_path, options);
        records = mergePredictionRecords(records, [prediction]);
        const index = records.length - 1;
        records[index] = preparePlateOcrRecord(records[index]);
        writeReviewOutputs(records, outputDir);
        if (records[index].plate_ocr_status === "pending") {
          runPlateOcrJob(records[index], options)
            .then((plateResult) => {
              records[index] = applyPlateOcrResult(records[index], plateResult);
              writeReviewOutputs(records, outputDir);
            })
            .catch((error) => {
              records[index] = applyPlateOcrError(records[index], error);
              writeReviewOutputs(records, outputDir);
            });
        }
        return sendJson(response, { record: publicRecord(records[index], index), prediction, summary: summarizeRecords(records) });
      }
      return sendJson(response, { message: "Not found" }, 404);
    } catch (error) {
      return sendJson(response, { message: error.message || String(error) }, 500);
    }
  });
  server.on("close", () => {
    closeFortCyberWorkers();
    closePlateOcrWorkers();
  });

  return {
    server,
    port,
    outputDir,
    get records() {
      return records;
    },
    listen() {
      return new Promise((resolveListen) => {
        server.listen(port, "127.0.0.1", () => resolveListen(`http://127.0.0.1:${port}`));
      });
    }
  };
}

export async function loadInitialRecords(options = {}) {
  const manifestPath = options.manifest ? resolve(options.manifest) : join(DEFAULT_OUTPUT_DIR, "vehicle-angle-dataset-manifest.json");
  const dataRoot = resolve(options.dataRoot || DEFAULT_DATA_ROOT);
  let records = existsSync(manifestPath) ? await readManifest(manifestPath) : await scanImageRecords(dataRoot, options);

  const predictionPath = options.predictions ? resolve(options.predictions) : join(DEFAULT_OUTPUT_DIR, "vehicle-angle-fort-cyber-proposed.json");
  if (existsSync(predictionPath)) {
    records = mergePredictionRecords(records, await readPredictionFile(predictionPath));
  }
  return records;
}

export async function scanImageRecords(dataRoot, options = {}) {
  if (!existsSync(dataRoot)) throw new Error(`Folder data tidak ditemukan: ${dataRoot}`);
  const files = [];
  await walkFiles(dataRoot, files);
  const imageFiles = files.filter(isVehicleImageFile).sort((a, b) => a.localeCompare(b));
  const limited = options.limit ? imageFiles.slice(0, Number(options.limit)) : imageFiles;
  return limited.map((filePath) => buildManifestRecord(filePath, dataRoot, readImageDimensions(filePath)));
}

function readImageDimensions(filePath) {
  try {
    return imageSize(readFileSync(filePath));
  } catch {
    return { width: 0, height: 0 };
  }
}

async function walkFiles(dir, files) {
  const handle = await opendir(dir);
  for await (const entry of handle) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) await walkFiles(fullPath, files);
    else if (entry.isFile()) files.push(fullPath);
  }
}

async function readManifest(manifestPath) {
  const raw = JSON.parse(await readFile(manifestPath, "utf8"));
  const records = Array.isArray(raw) ? raw : raw.records || [];
  return records.map((record) => ({
    file_path: resolve(record.file_path),
    file_name: record.file_name || basename(record.file_path),
    vehicle_group: record.vehicle_group || basename(dirname(record.file_path)),
    image_width: Number(record.image_width || 0),
    image_height: Number(record.image_height || 0),
    proposed_label: record.proposed_label || "",
    review_label: record.review_label || "",
    label_status: record.label_status || "needs_review",
    fort_cyber_angle_degrees: record.fort_cyber_angle_degrees ?? "",
    fort_cyber_angle_class: record.fort_cyber_angle_class || "",
    fort_cyber_slot_angle_class: record.fort_cyber_slot_angle_class || normalizeFortCyberAngleClassForSlot(record.fort_cyber_angle_class || "", record.proposed_label || ""),
    fort_cyber_class_confidence: record.fort_cyber_class_confidence ?? "",
    fort_cyber_elapsed_ms: record.fort_cyber_elapsed_ms ?? "",
    plate_ocr_status: record.plate_ocr_status || "",
    plate_number: record.plate_number || "",
    plate_ocr_engine: record.plate_ocr_engine || "",
    plate_ocr_elapsed_ms: record.plate_ocr_elapsed_ms ?? "",
    plate_ocr_raw_text: record.plate_ocr_raw_text || "",
    plate_ocr_error: record.plate_ocr_error || "",
    reviewed_at: record.reviewed_at || ""
  }));
}

async function readPredictionFile(predictionPath) {
  const raw = JSON.parse(await readFile(predictionPath, "utf8"));
  return Array.isArray(raw) ? raw : raw.results || [];
}

async function inspectVehiclePhoto(record = {}, options = {}) {
  const started = Date.now();
  if (detectDocumentLikeFileName(record.file_name || record.file_path)) {
    return {
      accepted: false,
      detected_type: "document",
      confidence: 0.98,
      evidence: "nama file menunjukkan dokumen identitas/kendaraan",
      elapsed_ms: Date.now() - started
    };
  }
  if (detectVehicleDetailLikeFileName(record.file_name || record.file_path)) {
    return {
      accepted: false,
      detected_type: "vehicle_detail",
      confidence: 0.96,
      evidence: "nama file menunjukkan foto detail/interior kendaraan, bukan slot angle exterior",
      elapsed_ms: Date.now() - started
    };
  }
  if (options.disableVehiclePhotoGuard || process.env.VEHICLE_PHOTO_GUARD === "off") {
    return { accepted: true, detected_type: "vehicle", confidence: null, evidence: "vehicle photo guard disabled", elapsed_ms: Date.now() - started };
  }
  if (typeof options.vehiclePhotoGuard === "function") {
    const result = await options.vehiclePhotoGuard(record);
    return {
      accepted: result?.accepted !== false,
      detected_type: result?.detected_type || (result?.accepted === false ? "non_vehicle" : "vehicle"),
      confidence: result?.confidence ?? null,
      evidence: result?.evidence || "",
      elapsed_ms: result?.elapsed_ms ?? Date.now() - started
    };
  }
  if (!existsSync(VEHICLE_PHOTO_GUARD_SCRIPT)) {
    return { accepted: true, detected_type: "vehicle", confidence: null, evidence: "vehicle photo guard script not found", elapsed_ms: Date.now() - started };
  }

  const pythonPath = options.vehicleGuardPythonPath || options.pythonPath || process.env.VEHICLE_PHOTO_GUARD_PYTHON || process.env.VEHICLE_YOLO_PYTHON || DEFAULT_PYTHON;
  try {
    const result = await runJsonPythonCommand(pythonPath, [VEHICLE_PHOTO_GUARD_SCRIPT, "--image", record.file_path], {
      timeoutMs: Number(options.vehiclePhotoGuardTimeoutMs || 10000)
    });
    return {
      accepted: result?.accepted !== false,
      detected_type: result?.detected_type || (result?.accepted === false ? "non_vehicle" : "vehicle"),
      confidence: result?.confidence ?? null,
      evidence: result?.evidence || "",
      signals: result?.signals || {},
      elapsed_ms: result?.elapsed_ms ?? Date.now() - started
    };
  } catch (error) {
    return {
      accepted: true,
      detected_type: "vehicle",
      confidence: null,
      evidence: `vehicle photo guard gagal: ${error?.message || String(error)}`,
      elapsed_ms: Date.now() - started
    };
  }
}

async function runFortCyberPrediction(filePath, options = {}) {
  const pythonPath = options.pythonPath || process.env.VEHICLE_YOLO_PYTHON || DEFAULT_PYTHON;
  const worker = getFortCyberWorker({ pythonPath });
  return worker.predict(filePath);
}

function preparePlateOcrRecord(record = {}) {
  if (!shouldRunPlateOcrForRecord(record)) {
    return {
      ...record,
      plate_ocr_status: "skipped",
      plate_ocr_engine: "paddleocr",
      plate_number: "",
      plate_ocr_error: record.proposed_label ? `OCR dilewati untuk kategori ${record.proposed_label}` : "OCR dilewati"
    };
  }
  return {
    ...record,
    plate_ocr_status: "pending",
    plate_ocr_engine: "paddleocr",
    plate_number: "",
    plate_ocr_error: ""
  };
}

async function runPlateOcrJob(record = {}, options = {}) {
  const pythonPath = options.plateOcrPythonPath || options.pythonPath || process.env.VEHICLE_PLATE_OCR_PYTHON || process.env.VEHICLE_YOLO_PYTHON || DEFAULT_PYTHON;
  const worker = getPlateOcrWorker({ pythonPath, timeoutMs: Number(options.plateOcrTimeoutMs || 120000) });
  const started = Date.now();
  const payload = await worker.predict(record.file_path);
  const plate = extractIndonesianPlateNumber(payload.lines || payload.texts || []);
  return {
    ...payload,
    ...plate,
    engine: "paddleocr",
    elapsed_ms: Date.now() - started,
    raw_text: payload.raw_text || (payload.lines || []).map((line) => line.text || "").join("\n")
  };
}

function applyPlateOcrResult(record = {}, result = {}) {
  return {
    ...record,
    plate_ocr_status: result.status || "not_found",
    plate_number: result.normalized || "",
    plate_ocr_engine: result.engine || "paddleocr",
    plate_ocr_elapsed_ms: result.elapsed_ms ?? "",
    plate_ocr_raw_text: result.raw_text || "",
    plate_ocr_source_text: result.source_text || "",
    plate_ocr_confidence: result.confidence ?? "",
    plate_ocr_candidates: Array.isArray(result.candidates) ? result.candidates : [],
    plate_ocr_error: result.error || ""
  };
}

function applyPlateOcrError(record = {}, error) {
  return {
    ...record,
    plate_ocr_status: "error",
    plate_number: "",
    plate_ocr_engine: "paddleocr",
    plate_ocr_error: error?.message || String(error || "OCR gagal")
  };
}

function runJsonPythonCommand(command, args = [], { timeoutMs = 120000 } = {}) {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(command, args, { cwd: WORKSPACE_ROOT, windowsHide: true });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill();
      rejectRun(new Error(`OCR timeout setelah ${timeoutMs} ms`));
    }, timeoutMs);
    child.stdout.on("data", (chunk) => { stdout += chunk.toString(); });
    child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
    child.on("error", (error) => {
      clearTimeout(timer);
      rejectRun(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) return rejectRun(new Error(stderr || stdout || `OCR exited with code ${code}`));
      try {
        resolveRun(JSON.parse(stdout));
      } catch (error) {
        rejectRun(new Error(`Output OCR tidak valid: ${error.message}; ${stderr || stdout.slice(0, 500)}`));
      }
    });
  });
}

export function closeFortCyberWorkers() {
  for (const worker of fortCyberWorkers.values()) {
    worker.close();
  }
  fortCyberWorkers.clear();
}

export function closePlateOcrWorkers() {
  for (const worker of plateOcrWorkers.values()) {
    worker.close();
  }
  plateOcrWorkers.clear();
}

function getFortCyberWorker({ pythonPath }) {
  const key = resolve(pythonPath);
  const existing = fortCyberWorkers.get(key);
  if (existing) return existing;
  const worker = createFortCyberWorker({ pythonPath });
  fortCyberWorkers.set(key, worker);
  return worker;
}

function createFortCyberWorker({ pythonPath }) {
  const scriptPath = join(__dirname, "vehicle-fort-cyber-angle.py");
  const child = spawn(pythonPath, [scriptPath, "--serve-stdio"], { cwd: WORKSPACE_ROOT, windowsHide: true });
  const pending = new Map();
  let stdoutBuffer = "";
  let stderrBuffer = "";
  let requestId = 0;
  let closed = false;

  child.stdout.on("data", (chunk) => {
    stdoutBuffer += chunk.toString();
    let newlineIndex = stdoutBuffer.indexOf("\n");
    while (newlineIndex >= 0) {
      const line = stdoutBuffer.slice(0, newlineIndex).trim();
      stdoutBuffer = stdoutBuffer.slice(newlineIndex + 1);
      if (line) handleFortCyberWorkerLine(line, pending);
      newlineIndex = stdoutBuffer.indexOf("\n");
    }
  });
  child.stderr.on("data", (chunk) => {
    stderrBuffer += chunk.toString();
  });
  child.on("error", (error) => {
    for (const item of pending.values()) item.reject(error);
    pending.clear();
  });
  child.on("close", (code) => {
    closed = true;
    for (const item of pending.values()) item.reject(new Error(stderrBuffer || `Fort Cyber worker exited with code ${code}`));
    pending.clear();
  });

  return {
    predict(filePath) {
      if (closed) return Promise.reject(new Error("Fort Cyber worker sudah berhenti."));
      const id = `fort-cyber-${++requestId}`;
      return new Promise((resolveRun, rejectRun) => {
        pending.set(id, { resolve: resolveRun, reject: rejectRun });
        child.stdin.write(`${JSON.stringify({ id, image: filePath })}\n`);
      });
    },
    close() {
      closed = true;
      for (const item of pending.values()) item.reject(new Error("Fort Cyber worker ditutup."));
      pending.clear();
      child.kill();
    }
  };
}

function handleFortCyberWorkerLine(line, pending) {
  try {
    const payload = JSON.parse(line);
    const item = pending.get(payload.id);
    if (!item) return;
    pending.delete(payload.id);
    if (payload.ok) item.resolve(payload.result);
    else item.reject(new Error(payload.error || "Fort Cyber worker gagal."));
  } catch (error) {
    for (const item of pending.values()) item.reject(new Error(`Output Fort Cyber worker tidak valid: ${error.message}`));
    pending.clear();
  }
}

function getPlateOcrWorker({ pythonPath, timeoutMs }) {
  const key = resolve(pythonPath);
  const existing = plateOcrWorkers.get(key);
  if (existing && !existing.closed) return existing;
  const worker = createPlateOcrWorker({ pythonPath, timeoutMs });
  plateOcrWorkers.set(key, worker);
  return worker;
}

function createPlateOcrWorker({ pythonPath, timeoutMs = 120000 }) {
  const scriptPath = join(__dirname, "vehicle-paddle-plate-ocr.py");
  const child = spawn(pythonPath, [scriptPath, "--serve-stdio"], { cwd: WORKSPACE_ROOT, windowsHide: true });
  const pending = new Map();
  let stdoutBuffer = "";
  let stderrBuffer = "";
  let requestId = 0;
  let closed = false;

  child.stdout.on("data", (chunk) => {
    stdoutBuffer += chunk.toString();
    let newlineIndex = stdoutBuffer.indexOf("\n");
    while (newlineIndex >= 0) {
      const line = stdoutBuffer.slice(0, newlineIndex).trim();
      stdoutBuffer = stdoutBuffer.slice(newlineIndex + 1);
      if (line) handlePlateOcrWorkerLine(line, pending);
      newlineIndex = stdoutBuffer.indexOf("\n");
    }
  });
  child.stderr.on("data", (chunk) => {
    stderrBuffer += chunk.toString();
  });
  child.on("error", (error) => {
    closed = true;
    for (const item of pending.values()) {
      clearTimeout(item.timer);
      item.reject(error);
    }
    pending.clear();
  });
  child.on("close", (code) => {
    closed = true;
    for (const item of pending.values()) {
      clearTimeout(item.timer);
      item.reject(new Error(stderrBuffer || `PaddleOCR worker exited with code ${code}`));
    }
    pending.clear();
  });

  return {
    get closed() {
      return closed;
    },
    predict(filePath) {
      if (closed) return Promise.reject(new Error("PaddleOCR worker sudah berhenti."));
      const id = `plate-ocr-${++requestId}`;
      return new Promise((resolveRun, rejectRun) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          rejectRun(new Error(`PaddleOCR timeout setelah ${timeoutMs} ms`));
          if (!closed) child.kill();
        }, timeoutMs);
        pending.set(id, { resolve: resolveRun, reject: rejectRun, timer });
        child.stdin.write(`${JSON.stringify({ id, image: filePath })}\n`);
      });
    },
    close() {
      closed = true;
      for (const item of pending.values()) {
        clearTimeout(item.timer);
        item.reject(new Error("PaddleOCR worker ditutup."));
      }
      pending.clear();
      child.kill();
    }
  };
}

function handlePlateOcrWorkerLine(line, pending) {
  let payload;
  try {
    payload = JSON.parse(line);
  } catch {
    return;
  }
  const item = pending.get(payload.id);
  if (!item) return;
  pending.delete(payload.id);
  clearTimeout(item.timer);
  if (payload.ok) item.resolve(payload.result);
  else item.reject(new Error(payload.error || "PaddleOCR worker gagal."));
}

function publicRecord(record, index) {
  return {
    ...record,
    index,
    image_url: `api/image?index=${index}`
  };
}

function summarizeRecords(records) {
  const confirmed = records.filter((record) => record.label_status === "confirmed").length;
  const needsReview = records.length - confirmed;
  const byLabel = Object.fromEntries([...REVIEW_LABELS].map((label) => [label, records.filter((record) => record.review_label === label).length]));
  return { total: records.length, confirmed, needs_review: needsReview, by_label: byLabel };
}

function streamImage(response, records, indexValue) {
  const index = Number(indexValue);
  if (!Number.isInteger(index) || index < 0 || index >= records.length) {
    return sendJson(response, { message: "Index foto tidak valid." }, 404);
  }
  const filePath = records[index].file_path;
  if (!existsSync(filePath)) return sendJson(response, { message: `File foto tidak ditemukan: ${filePath}` }, 404);
  response.writeHead(200, { "content-type": contentTypeForImage(filePath), "cache-control": "no-store" });
  createReadStream(filePath).pipe(response);
}

function contentTypeForImage(filePath) {
  const ext = extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".bmp") return "image/bmp";
  return "image/jpeg";
}

async function readJsonBody(request) {
  let raw = "";
  for await (const chunk of request) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

async function readRawBody(request, limitBytes = 25 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of request) {
    total += chunk.length;
    if (total > limitBytes) throw new Error("File upload terlalu besar.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function saveUploadedImage(request, outputDir) {
  const headerName = request.headers["x-file-name"] || "uploaded.jpg";
  const decodedName = decodeURIComponent(Array.isArray(headerName) ? headerName[0] : headerName);
  const safeName = normalizeUploadFileName(decodedName);
  if (!safeName) throw new Error("Upload harus berupa file image: jpg, jpeg, png, webp, atau bmp.");
  const body = await readRawBody(request);
  if (!body.length) throw new Error("File upload kosong.");
  const uploadDir = join(outputDir, "uploads");
  mkdirSync(uploadDir, { recursive: true });
  const uploadPath = join(uploadDir, `${Date.now()}-${randomUUID()}-${safeName}`);
  writeFileSync(uploadPath, body);
  return buildUploadedImageRecord(uploadPath, readImageDimensions(uploadPath));
}

function writeReviewOutputs(records, outputDir) {
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, "vehicle-angle-reviewed-labels.json"), `${JSON.stringify(records, null, 2)}\n`, "utf8");
  writeFileSync(join(outputDir, "vehicle-angle-reviewed-labels.csv"), recordsToCsv(records), "utf8");
}

function sendJson(response, payload, status = 200) {
  return send(response, status, JSON.stringify(payload), JSON_HEADERS);
}

function send(response, status, body, headers = {}) {
  response.writeHead(status, headers);
  response.end(body);
}

function pathKey(filePath = "") {
  return resolve(String(filePath || "")).toLowerCase();
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildReviewHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Vehicle Angle</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f4f7fb;
      --surface: #ffffff;
      --ink: #17202c;
      --muted: #617084;
      --border: #d4dde8;
      --accent: #008c95;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: var(--bg);
      color: var(--ink);
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      letter-spacing: 0;
    }
    .app {
      width: min(760px, 100%);
      display: grid;
      gap: 16px;
    }
    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    h1 {
      margin: 0;
      font-size: 20px;
      line-height: 1.2;
    }
    .status {
      color: var(--muted);
      font-size: 13px;
    }
    .drop {
      display: grid;
      gap: 12px;
      padding: 18px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface);
    }
    input[type="file"] {
      width: 100%;
      min-height: 42px;
      padding: 8px;
      border: 1px solid var(--border);
      border-radius: 7px;
      background: #f8fbfe;
      color: var(--muted);
      font: inherit;
    }
    .preview {
      display: grid;
      gap: 14px;
      padding: 18px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface);
    }
    .photo-wrap {
      min-height: 340px;
      display: grid;
      place-items: center;
      overflow: hidden;
      border-radius: 7px;
      background:
        linear-gradient(45deg, #1c2734 25%, transparent 25%) 0 0 / 24px 24px,
        linear-gradient(45deg, transparent 75%, #1c2734 75%) 0 0 / 24px 24px,
        linear-gradient(45deg, transparent 75%, #1c2734 75%) 12px 12px / 24px 24px,
        linear-gradient(45deg, #1c2734 25%, #111923 25%) 12px 12px / 24px 24px;
    }
    .photo {
      display: none;
      width: 100%;
      max-height: 62vh;
      object-fit: contain;
    }
    .result {
      display: grid;
      grid-template-columns: 96px minmax(0, 1fr);
      gap: 12px;
      align-items: center;
      font-size: 14px;
    }
    .result span:first-child {
      color: var(--muted);
    }
    .angle {
      min-height: 36px;
      display: inline-flex;
      align-items: center;
      width: fit-content;
      min-width: 96px;
      padding: 0 14px;
      border-radius: 7px;
      background: #e5f7f8;
      color: #005d66;
      font-size: 18px;
      font-weight: 800;
    }
    @media (max-width: 640px) {
      body { padding: 14px; place-items: start center; }
      .top { align-items: flex-start; flex-direction: column; }
      .photo-wrap { min-height: 260px; }
    }
  </style>
</head>
<body>
  <main class="app">
    <div class="top">
      <h1>Vehicle Angle</h1>
      <div class="status" id="status">Choose a photo</div>
    </div>
    <section class="drop">
      <input id="uploadInput" type="file" accept="image/*">
    </section>
    <section class="preview">
      <div class="photo-wrap"><img id="photo" class="photo" alt="Vehicle photo"></div>
      <div class="result"><span>Kategori angle</span><strong class="angle" id="categoryAngle">-</strong></div>
      <div class="result"><span>Detail angle</span><strong class="angle" id="detailAngle">-</strong></div>
      <div class="result"><span>Nomor polisi</span><strong class="angle" id="plateNumber">-</strong></div>
    </section>
  </main>
  <script>
    const input = document.getElementById("uploadInput");
    const status = document.getElementById("status");
    const photo = document.getElementById("photo");
    const categoryAngle = document.getElementById("categoryAngle");
    const detailAngle = document.getElementById("detailAngle");
    const plateNumber = document.getElementById("plateNumber");

    function setStatus(text) {
      status.textContent = text;
    }

    async function uploadPhoto() {
      const file = input.files && input.files[0];
      if (!file) return;
      setStatus("Processing");
      categoryAngle.textContent = "-";
      detailAngle.textContent = "-";
      plateNumber.textContent = "-";
      photo.style.display = "block";
      photo.src = URL.createObjectURL(file);
      try {
        const response = await fetch("api/upload", {
          method: "POST",
          headers: {
            "content-type": file.type || "application/octet-stream",
            "x-file-name": encodeURIComponent(file.name)
          },
          body: file
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Upload failed");
        photo.src = payload.record.image_url;
        categoryAngle.textContent = payload.record.proposed_label || "-";
        detailAngle.textContent = payload.record.fort_cyber_slot_angle_class || "-";
        renderPlateOcr(payload.record);
        if (payload.record.plate_ocr_status === "pending") pollPlateOcr(payload.record.index);
        if (payload.record.vehicle_photo_status === "rejected") setStatus(payload.record.vehicle_photo_evidence || "Bukan foto kendaraan");
        else setStatus("Ready");
      } catch (error) {
        setStatus(error.message);
      }
    }

    function renderPlateOcr(record) {
      const status = record?.plate_ocr_status || "";
      if (status === "pending") plateNumber.textContent = "Reading...";
      else if (status === "skipped") plateNumber.textContent = "Skipped";
      else if (status === "found") plateNumber.textContent = record.plate_number || "-";
      else if (status === "needs_review") plateNumber.textContent = record.plate_number ? "Candidate: " + record.plate_number : "-";
      else if (status === "not_found") plateNumber.textContent = "-";
      else if (status === "error") plateNumber.textContent = "Error";
      else plateNumber.textContent = record?.plate_number || "-";
    }

    async function pollPlateOcr(index) {
      for (let attempt = 0; attempt < 60; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        const response = await fetch(\`api/ocr?index=\${encodeURIComponent(index)}\`);
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "OCR polling failed");
        renderPlateOcr(payload.record);
        if (payload.record.plate_ocr_status !== "pending") return;
      }
      plateNumber.textContent = "Still reading";
    }

    input.addEventListener("change", () => uploadPhoto());
  </script>
</body>
</html>`;
}

function buildLegacyReviewHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Vehicle Angle Review</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f4f7fb;
      --surface: #ffffff;
      --surface-2: #eef3f8;
      --ink: #17202c;
      --muted: #617084;
      --border: #d4dde8;
      --accent: #008c95;
      --accent-dark: #006c75;
      --danger: #b42318;
      --shadow: 0 18px 45px rgba(25, 38, 62, 0.12);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      overflow: hidden;
      background: var(--bg);
      color: var(--ink);
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      letter-spacing: 0;
    }
    button, input, select { font: inherit; }
    .app {
      min-height: 100vh;
      display: grid;
      grid-template-rows: 56px minmax(0, 1fr);
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 0 18px;
      background: #14202d;
      color: white;
      border-bottom: 1px solid rgba(255,255,255,0.08);
    }
    .brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .mark {
      width: 28px;
      height: 28px;
      display: inline-grid;
      place-items: center;
      border-radius: 6px;
      background: #19a7ad;
      color: white;
      font-weight: 800;
      font-size: 15px;
    }
    h1 { margin: 0; font-size: 16px; line-height: 1.2; font-weight: 750; }
    .header-actions { display: flex; align-items: center; gap: 10px; color: rgba(255,255,255,0.74); font-size: 13px; }
    .shell {
      height: calc(100vh - 56px);
      min-height: 0;
      display: grid;
      grid-template-columns: 260px minmax(420px, 1fr) 320px;
      gap: 14px;
      padding: 14px;
    }
    .panel {
      min-height: 0;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      box-shadow: var(--shadow);
    }
    .left, .right { display: grid; grid-template-rows: auto auto minmax(0, 1fr); overflow: hidden; }
    .left { align-self: start; max-height: min(640px, calc(100vh - 84px)); }
    .panel-head { padding: 14px; border-bottom: 1px solid var(--border); }
    .panel-title { margin: 0; font-size: 13px; font-weight: 750; line-height: 1.3; }
    .counts {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      padding: 10px 12px;
      border-bottom: 1px solid var(--border);
    }
    .count {
      padding: 8px 7px;
      border: 1px solid var(--border);
      border-radius: 7px;
      background: #f8fbfe;
    }
    .count strong { display: block; font-size: 17px; line-height: 1; }
    .count span { display: block; margin-top: 4px; color: var(--muted); font-size: 10px; }
    .list {
      overflow: auto;
      padding: 7px;
    }
    .row {
      width: 100%;
      display: grid;
      grid-template-columns: 42px minmax(0, 1fr) 48px;
      gap: 8px;
      align-items: center;
      padding: 6px;
      border: 1px solid transparent;
      border-radius: 7px;
      background: transparent;
      color: var(--ink);
      text-align: left;
      cursor: pointer;
    }
    .row:hover { background: #f3f7fb; }
    .row.active { border-color: #83cdd2; background: #eaf8f9; }
    .thumb {
      width: 42px;
      aspect-ratio: 1;
      object-fit: cover;
      border-radius: 6px;
      background: #dce5ee;
    }
    .row-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; font-weight: 750; }
    .row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); font-size: 10px; margin-top: 2px; }
    .chip {
      min-width: 44px;
      max-width: 48px;
      overflow: hidden;
      text-overflow: ellipsis;
      padding: 4px 5px;
      border-radius: 6px;
      border: 1px solid var(--border);
      color: var(--muted);
      background: white;
      font-size: 10px;
      text-align: center;
    }
    .chip.confirmed { color: #067647; border-color: #9ed7b9; background: #ecfdf3; }
    .viewer {
      min-height: 0;
      display: grid;
      grid-template-rows: minmax(0, 1fr) auto;
      overflow: hidden;
    }
    .canvas {
      position: relative;
      min-height: 0;
      display: grid;
      place-items: center;
      overflow: hidden;
      padding: 18px;
      background:
        linear-gradient(45deg, #1c2734 25%, transparent 25%) 0 0 / 24px 24px,
        linear-gradient(45deg, transparent 75%, #1c2734 75%) 0 0 / 24px 24px,
        linear-gradient(45deg, transparent 75%, #1c2734 75%) 12px 12px / 24px 24px,
        linear-gradient(45deg, #1c2734 25%, #111923 25%) 12px 12px / 24px 24px;
    }
    .photo {
      display: block;
      position: absolute;
      inset: 18px;
      width: calc(100% - 36px);
      height: calc(100% - 36px);
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      border-radius: 7px;
      box-shadow: 0 22px 60px rgba(0,0,0,0.35);
      background: #0f1720;
    }
    .viewer-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 14px;
      border-top: 1px solid var(--border);
      background: var(--surface);
    }
    .nav-buttons { display: flex; gap: 8px; }
    .btn {
      min-height: 36px;
      padding: 0 12px;
      border: 1px solid var(--border);
      border-radius: 7px;
      background: white;
      color: var(--ink);
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .btn:hover { border-color: #9db0c4; background: #f8fbfe; }
    .btn.primary { border-color: var(--accent); background: var(--accent); color: white; }
    .btn.primary:hover { background: var(--accent-dark); }
    .btn.danger { color: var(--danger); }
    .btn:disabled { opacity: 0.48; cursor: not-allowed; }
    .file-title { min-width: 0; }
    .file-title strong { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
    .file-title span { display: block; color: var(--muted); font-size: 12px; margin-top: 2px; }
    .right { grid-template-rows: auto minmax(0, 1fr) auto; }
    .inspector {
      overflow: auto;
      padding: 14px;
    }
    .label-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 14px;
    }
    .upload-box {
      display: grid;
      gap: 8px;
      margin-bottom: 14px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--border);
    }
    .upload-input {
      width: 100%;
      min-height: 36px;
      color: var(--muted);
      font-size: 12px;
    }
    .label-btn {
      min-height: 58px;
      padding: 8px;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: #f8fbfe;
      color: var(--ink);
      text-align: left;
      cursor: pointer;
    }
    .label-btn:hover { border-color: #83cdd2; background: #eefafb; }
    .label-btn.active { border-color: var(--accent); background: #dff6f8; }
    .label-btn strong { display: block; font-size: 15px; line-height: 1.1; }
    .label-btn span { display: block; margin-top: 6px; color: var(--muted); font-size: 11px; }
    .section { border-top: 1px solid var(--border); padding-top: 14px; margin-top: 14px; }
    .meta { display: grid; gap: 9px; }
    .meta-row { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 10px; font-size: 12px; line-height: 1.35; }
    .meta-row span:first-child { color: var(--muted); }
    .meta-row span:last-child { overflow-wrap: anywhere; font-weight: 650; }
    .status {
      padding: 12px 14px;
      border-top: 1px solid var(--border);
      color: var(--muted);
      font-size: 12px;
      line-height: 1.45;
      background: #f8fbfe;
    }
    .empty { padding: 24px; color: var(--muted); text-align: center; }
    @media (max-width: 1100px) {
      .shell { grid-template-columns: 240px minmax(360px, 1fr); }
      .right { grid-column: 1 / -1; min-height: 280px; }
    }
    @media (max-width: 760px) {
      body { overflow: auto; }
      .app { grid-template-rows: auto auto; }
      header { align-items: flex-start; flex-direction: column; padding: 12px 14px; }
      .shell {
        height: auto;
        grid-template-columns: 1fr;
      }
      .left { min-height: 260px; }
      .viewer {
        grid-template-rows: auto auto;
        overflow: visible;
      }
      .canvas { min-height: 56vh; }
      .viewer-foot { align-items: stretch; flex-direction: column; }
      .nav-buttons { width: 100%; }
      .nav-buttons .btn { flex: 1; }
    }
  </style>
</head>
<body>
  <div class="app">
    <header>
      <div class="brand"><span class="mark">V</span><h1>Vehicle Angle Review</h1></div>
      <div class="header-actions"><span id="saveState">Loading</span><a id="csvLink" href="/api/export.csv" style="color:inherit">CSV</a></div>
    </header>
    <main class="shell">
      <aside class="panel left">
        <div class="panel-head"><p class="panel-title">Photo Queue</p></div>
        <div class="counts">
          <div class="count"><strong id="totalCount">0</strong><span>Total</span></div>
          <div class="count"><strong id="confirmedCount">0</strong><span>Done</span></div>
          <div class="count"><strong id="needsCount">0</strong><span>Review</span></div>
        </div>
        <div id="photoList" class="list"></div>
      </aside>
      <section class="panel viewer">
        <div class="canvas"><img id="photo" class="photo" alt="Vehicle photo" /></div>
        <div class="viewer-foot">
          <div class="file-title"><strong id="fileName">No image</strong><span id="fileMeta">-</span></div>
          <div class="nav-buttons">
            <button class="btn" id="prevBtn" type="button">Previous</button>
            <button class="btn" id="nextBtn" type="button">Next</button>
          </div>
        </div>
      </section>
      <aside class="panel right">
        <div class="panel-head"><p class="panel-title">Label Inspector</p></div>
        <div class="inspector">
          <div class="upload-box">
            <input class="upload-input" id="uploadInput" type="file" accept="image/*">
            <button class="btn primary" id="uploadBtn" type="button" style="width:100%">Upload Photo</button>
          </div>
          <div class="label-grid" id="labelGrid"></div>
          <button class="btn primary" id="predictBtn" type="button" style="width:100%">Run Fort Cyber</button>
          <button class="btn" id="useProposedBtn" type="button" style="width:100%;margin-top:8px">Use Proposed Label</button>
          <div class="section meta" id="metadata"></div>
        </div>
        <div class="status" id="status">Ready</div>
      </aside>
    </main>
  </div>
  <script>
    const labels = [
      ["front", "1"],
      ["rear", "2"],
      ["side", "3"],
      ["invalid", "4"]
    ];
    const state = { records: [], summary: null, index: 0, saving: false };
    const $ = (id) => document.getElementById(id);

    function setStatus(text) {
      $("status").textContent = text;
      $("saveState").textContent = text;
    }

    async function api(path, options = {}) {
      const response = await fetch(path, {
        ...options,
        headers: { "content-type": "application/json", ...(options.headers || {}) }
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Request failed");
      return payload;
    }

    async function loadState() {
      const payload = await api("/api/state");
      state.records = payload.records || [];
      state.summary = payload.summary || {};
      render();
      setStatus("Ready");
    }

    function current() {
      return state.records[state.index] || null;
    }

    function render() {
      renderCounts();
      renderList();
      renderViewer();
      renderLabels();
      renderMetadata();
    }

    function renderCounts() {
      $("totalCount").textContent = state.summary?.total ?? state.records.length;
      $("confirmedCount").textContent = state.summary?.confirmed ?? 0;
      $("needsCount").textContent = state.summary?.needs_review ?? state.records.length;
    }

    function renderList() {
      const list = $("photoList");
      list.innerHTML = "";
      if (!state.records.length) {
        list.innerHTML = '<div class="empty">No photos loaded</div>';
        return;
      }
      const start = Math.max(0, state.index - 8);
      const end = Math.min(state.records.length, state.index + 14);
      for (let i = start; i < end; i += 1) {
        const record = state.records[i];
        const button = document.createElement("button");
        button.type = "button";
        button.className = "row" + (i === state.index ? " active" : "");
        button.onclick = () => { state.index = i; render(); };
        button.innerHTML = \`
          <img class="thumb" src="\${record.image_url}" alt="">
          <span style="min-width:0"><span class="row-name">\${escapeHtml(record.file_name)}</span><span class="row-sub">\${escapeHtml(shortGroup(record.vehicle_group || "-"))}</span></span>
          <span class="chip \${record.label_status === "confirmed" ? "confirmed" : ""}">\${escapeHtml(record.review_label || record.proposed_label || "-")}</span>
        \`;
        list.appendChild(button);
      }
    }

    function renderViewer() {
      const record = current();
      $("prevBtn").disabled = state.index <= 0;
      $("nextBtn").disabled = state.index >= state.records.length - 1;
      if (!record) {
        $("photo").removeAttribute("src");
        $("fileName").textContent = "No image";
        $("fileMeta").textContent = "-";
        return;
      }
      $("photo").src = record.image_url;
      $("fileName").textContent = record.file_name;
      $("fileMeta").textContent = \`\${state.index + 1} / \${state.records.length} - \${record.image_width || 0} x \${record.image_height || 0}\`;
    }

    function renderLabels() {
      const record = current();
      const grid = $("labelGrid");
      grid.innerHTML = "";
      for (const [label, key] of labels) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "label-btn" + (record?.review_label === label ? " active" : "");
        button.onclick = () => saveLabel(label);
        button.innerHTML = \`<strong>\${label}</strong><span>Key \${key}</span>\`;
        grid.appendChild(button);
      }
    }

    function renderMetadata() {
      const record = current();
      const meta = $("metadata");
      if (!record) {
        meta.innerHTML = "";
        return;
      }
      const rows = [
        ["Group", record.vehicle_group || "-"],
        ["Path", record.file_path || "-"],
        ["Review", record.review_label || "-"],
        ["Angle", record.proposed_label || "-"]
      ];
      meta.innerHTML = rows.map(([name, value]) => \`<div class="meta-row"><span>\${escapeHtml(name)}</span><span>\${escapeHtml(value)}</span></div>\`).join("");
    }

    async function uploadPhoto() {
      const input = $("uploadInput");
      const file = input.files && input.files[0];
      if (!file) {
        setStatus("Choose a photo first");
        return;
      }
      try {
        $("uploadBtn").disabled = true;
        setStatus("Uploading");
        const response = await fetch("/api/upload", {
          method: "POST",
          headers: {
            "content-type": file.type || "application/octet-stream",
            "x-file-name": encodeURIComponent(file.name)
          },
          body: file
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Upload failed");
        state.records.push(payload.record);
        state.summary = payload.summary;
        state.index = payload.record.index;
        input.value = "";
        render();
        setStatus("Prediction ready");
      } catch (error) {
        setStatus(error.message);
      } finally {
        $("uploadBtn").disabled = false;
      }
    }

    async function saveLabel(label) {
      const record = current();
      if (!record) return;
      try {
        setStatus("Saving");
        const payload = await api("/api/label", {
          method: "POST",
          body: JSON.stringify({ index: state.index, label })
        });
        state.records[state.index] = payload.record;
        state.summary = payload.summary;
        if (state.index < state.records.length - 1) state.index += 1;
        render();
        setStatus("Saved");
      } catch (error) {
        setStatus(error.message);
      }
    }

    async function predictCurrent() {
      const record = current();
      if (!record) return;
      try {
        $("predictBtn").disabled = true;
        setStatus("Running Fort Cyber");
        const payload = await api("/api/predict", {
          method: "POST",
          body: JSON.stringify({ index: state.index })
        });
        state.records[state.index] = payload.record;
        state.summary = payload.summary;
        render();
        setStatus("Prediction ready");
      } catch (error) {
        setStatus(error.message);
      } finally {
        $("predictBtn").disabled = false;
      }
    }

    function escapeHtml(value) {
      return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[char]));
    }

    function shortGroup(value) {
      const text = String(value || "");
      return text.replace(/^\\d{4}-\\d{2}-\\d{2}\\s*-\\s*/i, "").replace(/\\s*-\\s*KBM$/i, "");
    }

    function formatMs(value) {
      const number = Number(value);
      if (!Number.isFinite(number) || number <= 0) return "-";
      if (number < 1000) return \`\${Math.round(number)} ms\`;
      return \`\${(number / 1000).toFixed(2)} s\`;
    }

    $("prevBtn").onclick = () => { state.index = Math.max(0, state.index - 1); render(); };
    $("nextBtn").onclick = () => { state.index = Math.min(state.records.length - 1, state.index + 1); render(); };
    $("uploadBtn").onclick = uploadPhoto;
    $("predictBtn").onclick = predictCurrent;
    $("useProposedBtn").onclick = () => {
      const label = current()?.proposed_label;
      if (label) saveLabel(label);
    };
    window.addEventListener("keydown", (event) => {
      if (event.target && ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName)) return;
      if (event.key === "ArrowLeft") $("prevBtn").click();
      if (event.key === "ArrowRight") $("nextBtn").click();
      if (event.key.toLowerCase() === "f") predictCurrent();
      const item = labels.find(([, key]) => key === event.key);
      if (item) saveLabel(item[0]);
    });
    loadState().catch((error) => setStatus(error.message));
  </script>
</body>
</html>`;
}

function parseArgs(argv = process.argv.slice(2)) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--manifest") options.manifest = argv[++index];
    else if (arg === "--predictions") options.predictions = argv[++index];
    else if (arg === "--data-root") options.dataRoot = argv[++index];
    else if (arg === "--output-dir") options.outputDir = argv[++index];
    else if (arg === "--python") options.pythonPath = argv[++index];
    else if (arg === "--vehicle-guard-python") options.vehicleGuardPythonPath = argv[++index];
    else if (arg === "--no-vehicle-photo-guard") options.disableVehiclePhotoGuard = true;
    else if (arg === "--port") options.port = Number(argv[++index]);
    else if (arg === "--limit") options.limit = Number(argv[++index]);
  }
  return options;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const app = await createVehicleAngleReviewServer(parseArgs());
  const url = await app.listen();
  console.log(`Vehicle angle review UI ready: ${url}`);
  console.log(`Output dir: ${app.outputDir}`);
}
