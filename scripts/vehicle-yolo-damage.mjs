import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { requiredViewForSlot } from "./vehicle-damage-rules.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));

export const VEHICLE_YOLO_VERSION = "vehicle-yolo-damage-v1";

export const DEFAULT_YOLO_MODEL_REPO = "harpreetsahota/car-dd-segmentation-yolov11";
export const DEFAULT_YOLO_MODEL_FILE = "best.pt";

const DEFAULT_PYTHON_PATH = "C:\\Users\\2789\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\python\\python.exe";
const DAMAGE_SCRIPT_PATH = join(__dirname, "vehicle-yolo-damage.py");
const yoloWorkers = new Map();

const LABEL_MAP = [
  { pattern: /scratch|scrape|gores|lecet|baret/i, type: "scratch", baseSeverity: "minor" },
  { pattern: /dent|penyok|deform|bonyok/i, type: "dent", baseSeverity: "moderate" },
  { pattern: /crack|retak/i, type: "crack", baseSeverity: "moderate" },
  { pattern: /glass|shatter|kaca/i, type: "broken", baseSeverity: "severe", partHint: "windshield" },
  { pattern: /(broken|pecah|retak|crack|damage|damaged).*(lamp|light|headlight|tail.*light|lampu)|(lamp|light|headlight|tail.*light|lampu).*(broken|pecah|retak|crack|damage|damaged)/i, type: "broken", baseSeverity: "severe", partHint: "headlight_left" },
  { pattern: /flat.*tire|tire.*flat|ban.*kemp(e|e)s|(broken|damaged|pecah|rusak).*(wheel|ban)|(wheel|ban).*(broken|damaged|pecah|rusak)/i, type: "broken", baseSeverity: "severe", partHint: "wheel" },
  { pattern: /broken|pecah|missing|hilang/i, type: "broken", baseSeverity: "severe" }
];

export function normalizeYoloDamageDetections(payload = {}, options = {}) {
  const image = normalizeImageMeta(payload.image || payload.image_size || payload);
  const minConfidence = Number.isFinite(Number(options.minConfidence)) ? Number(options.minConfidence) : 0.2;
  const detections = Array.isArray(payload.detections) ? payload.detections : [];
  const viewDetection = normalizeViewDetection(payload.view_detection || payload.vehicle_view || payload.view || {});
  return {
    ok: payload.ok !== false,
    version: VEHICLE_YOLO_VERSION,
    provider: payload.provider || "local-yolo",
    model: payload.model || options.model || "unknown",
    elapsedMs: Number(payload.elapsedMs || payload.elapsed_ms || 0) || 0,
    error: payload.error || null,
    setupHint: payload.setupHint || null,
    image,
    view_detection: viewDetection,
    plate_ocr: normalizePlateOcr(payload.plate_ocr || payload.plateOcr || payload.license_plate_ocr || {}),
    detections: detections
      .map((item) => normalizeYoloDetection(item, image))
      .filter((item) => item.confidence >= minConfidence)
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 30),
    raw: payload.raw || null
  };
}

export function buildYoloVehicleEvidence(screening = {}, declaredData = {}) {
  const normalized = normalizeYoloDamageDetections(screening, {
    model: screening.model,
    minConfidence: declaredData.yoloMinConfidence
  });
  const requiredView = normalizeView(declaredData.requiredView || requiredViewForSlot(declaredData.slot));
  const viewCandidate = normalizeView(normalized.view_detection?.detected_view || "unknown");
  const plateOcr = normalized.plate_ocr || normalizePlateOcr({});
  const detections = normalized.detections.filter((detection) => isDetectionInExpectedVehicleRegion(detection, requiredView));
  const ignoredDetections = normalized.detections.filter((detection) => !isDetectionInExpectedVehicleRegion(detection, requiredView));
  const damages = dedupeDamages(detections.flatMap((detection) => detectionToDamages(detection, requiredView)));
  let detectedView = viewCandidate;
  const headlightEvidence = damages.some((damage) => ["headlight_left", "headlight_right"].includes(damage.part));
  if (viewCandidate === "document" && requiredView === "front" && plateOcr.normalized && headlightEvidence) {
    detectedView = "front";
  }
  if (["interior_dashboard", "speedometer", "vin"].includes(viewCandidate) && ["front", "rear"].includes(requiredView) && plateOcr.normalized) {
    detectedView = requiredView;
  }
  if (isFalseRearSpareFrontView(viewCandidate, requiredView, normalized.view_detection, plateOcr, declaredData)) {
    detectedView = "front";
  }

  return {
    slot: declaredData.slot || "unknown",
    required_view: requiredView,
    detected_view: detectedView,
    vehicle_visible: true,
    vehicle_type: declaredData.vehicleType || "unknown",
    plate_visible: !["front", "rear"].includes(requiredView) || ["front", "rear"].includes(detectedView) || Boolean(plateOcr.normalized),
    plate_ocr: plateOcr,
    odometer_visible: ["speedometer", "interior_dashboard"].includes(requiredView)
      ? ["speedometer", "interior_dashboard"].includes(detectedView)
      : true,
    vin_visible: requiredView !== "vin" || detectedView === "vin",
    screenshot_suspected: false,
    quality: "acceptable",
    quality_issues: [],
    detected_parts: [...new Set(damages.map((damage) => damage.part).filter(Boolean))],
    panel_inspection: [],
    damages,
    cannot_determine: [],
    evidence_confidence: normalized.detections.length
      ? Math.max(...detections.map((item) => item.confidence), 0)
      : normalized.view_detection?.confidence || 0,
    notes: normalized.detections.length
      ? `YOLO damage screening menemukan ${normalized.detections.length} indikasi damage.`
      : "YOLO damage screening tidak menemukan indikasi damage.",
    yolo_damage_screening: normalized
      ? {
          ...normalized,
          detections,
          ignored_detections: ignoredDetections
        }
      : normalized
  };
}

export function mergeYoloDamageIntoEvidence(aiEvidence = {}, screening = {}, declaredData = {}) {
  const yoloEvidence = buildYoloVehicleEvidence(screening, declaredData);
  const existingDamages = Array.isArray(aiEvidence.damages) ? aiEvidence.damages : [];
  return {
    ...aiEvidence,
    damages: [...existingDamages, ...yoloEvidence.damages],
    detected_parts: [
      ...new Set([
        ...(Array.isArray(aiEvidence.detected_parts) ? aiEvidence.detected_parts : []),
        ...yoloEvidence.detected_parts
      ])
    ],
    yolo_damage_screening: yoloEvidence.yolo_damage_screening,
    notes: [aiEvidence.notes, yoloEvidence.notes].filter(Boolean).join(" | ")
  };
}

export async function runYoloDamageModel({
  imagePath,
  modelPath,
  pythonPath,
  confidence = 0.2,
  imageSize = 1024,
  sideCrops = false,
  plateOcr = false,
  expectedView = "",
  expectedPlate = "",
  timeoutMs = 90000
} = {}) {
  if (!imagePath) throw new Error("imagePath wajib diisi untuk YOLO damage screening.");
  const resolvedModelPath = resolve(modelPath || process.env.VEHICLE_YOLO_MODEL_PATH || join(process.cwd(), "models", "vehicle-damage", DEFAULT_YOLO_MODEL_FILE));
  if (!existsSync(resolvedModelPath)) {
    return normalizeYoloDamageDetections({
      ok: false,
      provider: "local-yolo",
      model: resolvedModelPath,
      detections: [],
      image: {},
      error: `YOLO model belum tersedia di ${resolvedModelPath}.`
    });
  }

  const executable = pythonPath || process.env.VEHICLE_YOLO_PYTHON || (existsSync(DEFAULT_PYTHON_PATH) ? DEFAULT_PYTHON_PATH : "python");
  const useWorker = process.env.VEHICLE_YOLO_PERSISTENT_WORKER !== "false";
  if (useWorker) {
    const output = await requestYoloWorker({
      executable,
      modelPath: resolvedModelPath,
      imagePath,
      confidence,
      imageSize,
      sideCrops,
      plateOcr,
      expectedView,
      expectedPlate,
      timeoutMs,
      device: process.env.VEHICLE_YOLO_DEVICE || ""
    });
    return normalizeYoloDamageDetections({
      ...output,
      model: output.model || resolvedModelPath
    }, { minConfidence: confidence });
  }

  const output = await spawnJson(executable, [
    "-u",
    DAMAGE_SCRIPT_PATH,
    "--image",
    imagePath,
    "--model",
    resolvedModelPath,
    "--conf",
    String(confidence),
    "--imgsz",
    String(imageSize),
    ...(sideCrops ? ["--side-crops"] : []),
    ...(plateOcr ? ["--plate-ocr"] : [])
  ], { timeoutMs });

  return normalizeYoloDamageDetections({
    ...output,
    model: output.model || resolvedModelPath
  }, { minConfidence: confidence });
}

function normalizeYoloDetection(item = {}, image = {}) {
  const className = String(item.class_name || item.name || item.label || item.class || "unknown").trim();
  const confidence = clamp01(item.confidence ?? item.conf ?? item.score ?? 0);
  const box = normalizeBox(item.box || item.bbox || item.xyxy);
  const areaRatio = normalizeAreaRatio(item.mask_area_ratio ?? item.area_ratio, box, image);
  const center = box
    ? {
        x: ((box[0] + box[2]) / 2) / Math.max(1, image.width || 1),
        y: ((box[1] + box[3]) / 2) / Math.max(1, image.height || 1)
      }
    : { x: 0.5, y: 0.5 };

  return {
    class_id: Number.isFinite(Number(item.class_id ?? item.cls)) ? Number(item.class_id ?? item.cls) : null,
    class_name: className,
    confidence,
    box,
    mask: item.mask || item.mask_polygon || item.polygon || null,
    mask_area_ratio: areaRatio,
    center,
    width_ratio: box ? Math.abs(box[2] - box[0]) / Math.max(1, image.width || 1) : 0,
    height_ratio: box ? Math.abs(box[3] - box[1]) / Math.max(1, image.height || 1) : 0,
    source_crop: item.source_crop || item.crop || "full"
  };
}

function detectionToDamages(detection, requiredView) {
  const mapped = mapDamageLabel(detection.class_name);
  if (mapped.type === "unknown") return [];
  const part = mapped.partHint ? adaptPartHint(mapped.partHint, requiredView, detection) : inferPartFromDetection(detection, requiredView);
  const severity = inferSeverity(mapped.baseSeverity, detection);
  const baseDamage = {
    part,
    type: mapped.type,
    severity,
    confidence: detection.confidence,
    evidence: buildEvidenceText(detection, part, mapped.type, severity),
    box: detection.box,
    mask: detection.mask,
    source: "yolo_damage_screening"
  };
  const adjacentPart = inferAdjacentCrossPanelPart(detection, requiredView, part);
  if (!adjacentPart) return [baseDamage];
  return [
    baseDamage,
    {
      ...baseDamage,
      part: adjacentPart,
      evidence: buildEvidenceText(detection, adjacentPart, mapped.type, severity)
    }
  ];
}

function mapDamageLabel(label) {
  const match = LABEL_MAP.find((item) => item.pattern.test(label));
  if (match) {
    return {
      type: match.type,
      baseSeverity: match.baseSeverity,
      partHint: match.partHint || null
    };
  }
  return { type: "unknown", baseSeverity: "unknown", partHint: null };
}

function inferSeverity(baseSeverity, detection) {
  if (baseSeverity === "scratch") return "minor";
  if (baseSeverity !== "minor") return baseSeverity;
  const longMark = Math.max(detection.width_ratio || 0, detection.height_ratio || 0) >= 0.32;
  const largeArea = Number(detection.mask_area_ratio || 0) >= 0.035;
  if (longMark || largeArea) return "minor";
  return "minor";
}

function inferPartFromDetection(detection, requiredView) {
  const x = detection.center?.x ?? 0.5;
  const y = detection.center?.y ?? 0.5;
  if (requiredView === "front") {
    if (y > 0.62) return "front_bumper";
    if (y < 0.38) return "hood";
    return x < 0.5 ? "headlight_left" : "headlight_right";
  }
  if (requiredView === "rear") {
    if (y > 0.62) return "rear_bumper";
    if (y < 0.38) return "trunk";
    return x < 0.5 ? "tail_light_left" : "tail_light_right";
  }
  if (requiredView === "left_side" || requiredView === "right_side" || requiredView === "side") {
    const side = requiredView === "right_side" ? "right" : "left";
    if (x < 0.24) return side === "right" ? "front_right_fender" : "front_left_fender";
    if (x > 0.76) return side === "right" ? "rear_right_fender" : "rear_left_fender";
    if (y > 0.78) return side === "right" ? "side_skirt_right" : "side_skirt_left";
    if (x < 0.5) return side === "right" ? "right_front_door" : "left_front_door";
    if (x < 0.76) return side === "right" ? "right_rear_door" : "left_rear_door";
    return side === "right" ? "right_side_panel" : "left_side_panel";
  }
  return "unknown";
}

function isDetectionInExpectedVehicleRegion(detection, requiredView) {
  const centerX = detection.center?.x ?? 0.5;
  const centerY = detection.center?.y ?? 0.5;
  if (centerX < 0 || centerX > 1 || centerY < 0 || centerY > 1) return false;
  if (!["left_side", "right_side", "side"].includes(requiredView)) return true;
  if (isLikelyFactorySideMouldingDetection(detection)) return false;
  const width = detection.width_ratio || 0;
  if (centerX < 0.035 && width < 0.06) return false;
  return true;
}

function isLikelyFactorySideMouldingDetection(detection) {
  if (detection.source_crop !== "full") return false;
  if (!/scratch/i.test(detection.class_name || "")) return false;
  const centerY = detection.center?.y ?? 0.5;
  return (detection.width_ratio || 0) >= 0.1
    && (detection.height_ratio || 0) <= 0.07
    && centerY >= 0.55
    && centerY <= 0.68;
}

function inferAdjacentCrossPanelPart(detection, requiredView, part) {
  if (!["left_side", "right_side", "side"].includes(requiredView)) return null;
  if (!detection.box || !detection.width_ratio) return null;
  if (!detection.source_crop || detection.source_crop === "full") return null;
  const rightEdgeRatio = (detection.center?.x ?? 0.5) + detection.width_ratio / 2;
  const crossesRearDoorQuarter = rightEdgeRatio >= 0.69 && ["left_rear_door", "right_rear_door"].includes(part);
  if (!crossesRearDoorQuarter) return null;
  return part === "right_rear_door" ? "rear_right_fender" : "rear_left_fender";
}

function dedupeDamages(damages) {
  const bestByKey = new Map();
  for (const damage of damages) {
    const key = `${damage.part}:${damage.type}:${damage.severity}`;
    const existing = bestByKey.get(key);
    if (!existing || damageRankingScore(damage) > damageRankingScore(existing)) {
      bestByKey.set(key, damage);
    }
  }
  return [...bestByKey.values()];
}

function damageRankingScore(damage) {
  const confidence = Number(damage.confidence || 0);
  const longScratchBonus = /memanjang|long|panjang/i.test(damage.evidence || "") ? 1 : 0;
  return longScratchBonus + confidence;
}

function adaptPartHint(partHint, requiredView, detection) {
  if (partHint === "headlight_left") {
    if (requiredView === "rear") return detection.center?.x < 0.5 ? "tail_light_left" : "tail_light_right";
    if (requiredView === "front") return detection.center?.x < 0.5 ? "headlight_left" : "headlight_right";
  }
  if (partHint === "windshield" && requiredView === "rear") return "rear_glass";
  return partHint;
}

function buildEvidenceText(detection, part, type, severity) {
  const pct = Math.round((detection.confidence || 0) * 100);
  const shape = type === "scratch" && (detection.width_ratio || 0) >= 0.1 ? " memanjang" : "";
  return `YOLO mendeteksi ${type}${shape} ${severity} pada ${part} (label ${detection.class_name}, confidence ${pct}%).`;
}

function normalizeImageMeta(value = {}) {
  const width = Number(value.width || value.w || value[0] || 0);
  const height = Number(value.height || value.h || value[1] || 0);
  return {
    width: Number.isFinite(width) && width > 0 ? width : 0,
    height: Number.isFinite(height) && height > 0 ? height : 0
  };
}

function normalizeView(value = "") {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "unknown";
}

function normalizeViewDetection(value = {}) {
  return {
    detected_view: normalizeView(value.detected_view || value.view || "unknown"),
    confidence: clamp01(value.confidence ?? 0),
    evidence: String(value.evidence || value.reason || "").trim(),
    signals: value.signals && typeof value.signals === "object" ? value.signals : {}
  };
}

function normalizePlateOcr(value = {}) {
  const text = String(value.text || value.raw_text || "").trim();
  const normalized = normalizePlateNumber(value.normalized || text);
  const candidates = Array.isArray(value.candidates)
    ? value.candidates.map(normalizePlateNumber).filter(Boolean).slice(0, 8)
    : normalized
      ? [normalized]
      : [];
  return {
    text,
    normalized,
    confidence: clamp01(value.confidence ?? 0),
    status: value.status || (normalized ? "read" : "unknown"),
    candidates,
    evidence: String(value.evidence || "").trim(),
    source_crop: String(value.source_crop || value.crop || "").trim(),
    box_ratio: normalizeRatioBox(value.box_ratio || value.boxRatio)
  };
}

function normalizePlateNumber(value = "") {
  return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function normalizeRatioBox(value) {
  if (!Array.isArray(value) || value.length < 4) return null;
  const numbers = value.slice(0, 4).map(Number);
  return numbers.every((item) => Number.isFinite(item)) ? numbers.map(clamp01) : null;
}

function isFalseRearSpareFrontView(viewCandidate, requiredView, viewDetection = {}, plateOcr = {}, declaredData = {}) {
  if (requiredView !== "front" || viewCandidate !== "rear") return false;
  const signals = viewDetection?.signals || {};
  if (!Array.isArray(signals.rear_spare_center)) return false;
  if (!plateOcr.normalized || plateOcr.status === "unknown") return false;
  const expectedPlate = normalizePlateNumber(declaredData.plateNumber || declaredData.licensePlate || "");
  const candidates = [plateOcr.normalized, ...(Array.isArray(plateOcr.candidates) ? plateOcr.candidates : [])].map(normalizePlateNumber);
  if (expectedPlate && !candidates.includes(expectedPlate)) return false;
  const plateCenter = estimatePlateCenter(plateOcr);
  if (!plateCenter) return false;
  const hasTailLampScores = Number(signals.tail_left_score || 0) > 0 || Number(signals.tail_right_score || 0) > 0;
  return !hasTailLampScores && plateCenter.y >= 0.6 && plateCenter.y <= 0.72 && plateCenter.x >= 0.28 && plateCenter.x <= 0.72;
}

function estimatePlateCenter(plateOcr = {}) {
  const box = plateOcr.box_ratio;
  if (!Array.isArray(box) || box.length < 4) return null;
  const rawX = (Number(box[0]) + Number(box[2])) / 2;
  const rawY = (Number(box[1]) + Number(box[3])) / 2;
  if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return null;
  switch (plateOcr.source_crop) {
    case "lower_center":
      return { x: 0.18 + rawX * 0.64, y: 0.42 + rawY * 0.48 };
    case "front_rear_plate_band":
      return { x: 0.25 + rawX * 0.5, y: 0.52 + rawY * 0.34 };
    case "rear_plate_tight":
      return { x: 0.3 + rawX * 0.4, y: 0.5 + rawY * 0.26 };
    case "rear_plate_low_tight":
      return { x: 0.28 + rawX * 0.44, y: 0.58 + rawY * 0.26 };
    case "plate_bottom":
      return { x: 0.18 + rawX * 0.64, y: 0.7 + rawY * 0.24 };
    default:
      return { x: rawX, y: rawY };
  }
}

function normalizeBox(value) {
  if (!Array.isArray(value) || value.length < 4) return null;
  const numbers = value.slice(0, 4).map(Number);
  return numbers.every(Number.isFinite) ? numbers : null;
}

function normalizeAreaRatio(value, box, image) {
  const explicit = Number(value);
  if (Number.isFinite(explicit) && explicit >= 0) return explicit;
  if (!box || !image.width || !image.height) return 0;
  const area = Math.abs(box[2] - box[0]) * Math.abs(box[3] - box[1]);
  return area / Math.max(1, image.width * image.height);
}

function clamp01(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(1, number));
}

function spawnJson(command, args, { timeoutMs }) {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(command, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill();
      rejectRun(new Error(`YOLO damage screening timeout setelah ${Math.round(timeoutMs / 1000)} detik.`));
    }, timeoutMs);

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
        rejectRun(new Error(stderr || `YOLO damage script gagal dengan exit code ${code}.`));
        return;
      }
      try {
        resolveRun(JSON.parse(stdout));
      } catch {
        rejectRun(new Error(`YOLO damage script tidak mengembalikan JSON valid. ${stderr || stdout}`));
      }
    });
  });
}

function requestYoloWorker({ executable, modelPath, imagePath, confidence, imageSize, sideCrops, plateOcr, expectedView, expectedPlate, timeoutMs, device }) {
  const worker = getYoloWorker({ executable, modelPath, confidence, imageSize, device });
  const id = randomUUID();
  return new Promise((resolveRun, rejectRun) => {
    const timer = setTimeout(() => {
      worker.pending.delete(id);
      rejectRun(new Error(`YOLO damage worker timeout setelah ${Math.round(timeoutMs / 1000)} detik.`));
    }, timeoutMs);

    worker.pending.set(id, {
      resolve: (payload) => {
        clearTimeout(timer);
        resolveRun(payload);
      },
      reject: (error) => {
        clearTimeout(timer);
        rejectRun(error);
      }
    });

    worker.child.stdin.write(`${JSON.stringify({
      id,
      image: imagePath,
      conf: confidence,
      imgsz: imageSize,
      side_crops: Boolean(sideCrops),
      plate_ocr: Boolean(plateOcr),
      expected_view: expectedView || "",
      expected_plate: expectedPlate || "",
      device: device || undefined
    })}\n`);
  });
}

function getYoloWorker({ executable, modelPath, confidence, imageSize, device }) {
  const key = JSON.stringify({ executable, modelPath, device: device || "" });
  const existing = yoloWorkers.get(key);
  if (existing && !existing.exited) return existing;

  const child = spawn(executable, [
    "-u",
    DAMAGE_SCRIPT_PATH,
    "--serve-stdio",
    "--model",
    modelPath,
    "--conf",
    String(confidence),
    "--imgsz",
    String(imageSize),
    ...(device ? ["--device", device] : [])
  ], { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });

  const worker = {
    child,
    pending: new Map(),
    buffer: "",
    stderr: "",
    exited: false
  };
  yoloWorkers.set(key, worker);

  child.stdout.on("data", (chunk) => {
    worker.buffer += chunk.toString();
    const lines = worker.buffer.split(/\r?\n/);
    worker.buffer = lines.pop() || "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith("{")) continue;
      let payload;
      try {
        payload = JSON.parse(trimmed);
      } catch {
        continue;
      }
      const pending = worker.pending.get(payload.id);
      if (!pending) continue;
      worker.pending.delete(payload.id);
      pending.resolve(payload);
    }
  });

  child.stderr.on("data", (chunk) => {
    worker.stderr += chunk.toString();
    if (worker.stderr.length > 8000) worker.stderr = worker.stderr.slice(-8000);
  });

  child.on("error", (error) => {
    rejectAllWorkerRequests(worker, error);
  });

  child.on("close", (code) => {
    worker.exited = true;
    yoloWorkers.delete(key);
    rejectAllWorkerRequests(worker, new Error(worker.stderr || `YOLO damage worker berhenti dengan exit code ${code}.`));
  });

  return worker;
}

function rejectAllWorkerRequests(worker, error) {
  for (const pending of worker.pending.values()) {
    pending.reject(error);
  }
  worker.pending.clear();
}
