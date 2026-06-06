import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { requiredViewForSlot } from "./vehicle-damage-rules.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FAST_SCRIPT_PATH = join(__dirname, "vehicle-yolo-damage.py");
const DEFAULT_PYTHON_PATH = "C:\\Users\\2789\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\python\\python.exe";
const fastWorkers = new Map();
const DEFAULT_FAST_SCREEN_TIMEOUT_MS = 45000;

export const VEHICLE_FAST_SCREEN_VERSION = "vehicle-fast-screen-v1";

export function prewarmFastVehicleScreenWorker({ pythonPath } = {}) {
  const executable = pythonPath || process.env.VEHICLE_YOLO_PYTHON || (existsSync(DEFAULT_PYTHON_PATH) ? DEFAULT_PYTHON_PATH : "python");
  getFastWorker({ executable });
}

export function closeFastVehicleScreenWorkers() {
  for (const worker of fastWorkers.values()) {
    for (const pending of worker.pending.values()) {
      pending.reject(new Error("Fast vehicle screen worker ditutup."));
    }
    worker.pending.clear();
    worker.process.kill();
  }
  fastWorkers.clear();
}

export async function runFastVehicleScreen({
  imagePath,
  pythonPath,
  plateOcr = false,
  cachedPlateOcr,
  expectedView = "",
  expectedPlate = "",
  timeoutMs = DEFAULT_FAST_SCREEN_TIMEOUT_MS
} = {}) {
  if (!imagePath) throw new Error("imagePath wajib diisi untuk fast vehicle screen.");
  const executable = pythonPath || process.env.VEHICLE_YOLO_PYTHON || (existsSync(DEFAULT_PYTHON_PATH) ? DEFAULT_PYTHON_PATH : "python");
  const worker = getFastWorker({ executable });
  const id = randomUUID();
  return new Promise((resolveRun, rejectRun) => {
    const timer = setTimeout(() => {
      worker.pending.delete(id);
      rejectRun(new Error(`Fast vehicle screen timeout setelah ${Math.round(timeoutMs / 1000)} detik.`));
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

    worker.process.stdin.write(`${JSON.stringify({
      id,
      image: imagePath,
      plate_ocr: Boolean(plateOcr),
      cached_plate_ocr: cachedPlateOcr || null,
      expected_view: expectedView || "",
      expected_plate: expectedPlate || ""
    })}\n`);
  });
}

export function applyFastVehicleScreenRules(screening = {}, declaredData = {}) {
  const requiredView = normalizeView(declaredData.requiredView || requiredViewForSlot(declaredData.slot));
  const detectedView = normalizeView(screening.view_detection?.detected_view || screening.detected_view || "unknown");
  const viewConfidence = clamp01(screening.view_detection?.confidence ?? screening.confidence ?? 0);
  const plateOcr = normalizePlateOcr(screening.plate_ocr || {});
  const isDocument = detectedView === "document";
  const vehicleVisible = screening.vehicle_visible !== false && !isDocument;
  const quality = screening.quality || "acceptable";
  const fraudReasons = detectFastFraudReasons(screening);

  const validityReasons = [];
  if (isDocument) validityReasons.push("dokumen, bukan foto kendaraan");
  else if (!vehicleVisible) validityReasons.push("bukan foto kendaraan atau kendaraan tidak terlihat jelas");
  if (quality === "poor") validityReasons.push("kualitas foto buruk");
  validityReasons.push(...fraudReasons);

  const viewReasons = [];
  if (requiredView !== "unknown" && detectedView === "unknown" && requiresConfirmedView(requiredView)) {
    viewReasons.push(`angle foto tidak dapat dipastikan untuk slot ${requiredView}`);
  } else if (requiredView !== "unknown" && detectedView !== "unknown" && !isCompatibleView(requiredView, detectedView)) {
    viewReasons.push(`slot meminta ${requiredView}, tetapi foto terbaca ${detectedView}`);
  }

  const plateValidation = validatePlate(requiredView, plateOcr, declaredData);
  const sidePairValidation = declaredData.sidePairEvidence
    ? applySidePairValidation(
        {
          slot: declaredData.slot,
          detected_view: detectedView,
          evidence_confidence: viewConfidence
        },
        declaredData.sidePairEvidence
      )
    : { status: "not_checked", result: "single_photo", blocking: false, reason: "pair sisi belum dicek" };
  const blockingReasons = [...validityReasons, ...viewReasons];
  if (plateValidation.status === "fail") blockingReasons.push(plateValidation.reason);
  if (sidePairValidation.status === "fail") blockingReasons.push(sidePairValidation.reason);

  let decisionResult = "accept";
  const decisionReasons = [];
  if (blockingReasons.length) {
    decisionResult = "retake_photo";
    decisionReasons.push(...blockingReasons);
  } else if (plateValidation.status === "partial_match") {
    decisionResult = "manual_survey";
    decisionReasons.push(plateValidation.reason);
  } else {
    decisionReasons.push("foto valid, angle sesuai, dan nomor polisi sesuai aturan slot");
  }

  const evidence = {
    slot: declaredData.slot || "unknown",
    required_view: requiredView,
    detected_view: detectedView,
    vehicle_visible: vehicleVisible,
    plate_visible: !requiresPlate(requiredView) || Boolean(plateOcr.normalized),
    plate_ocr: plateOcr,
    quality,
    fraud_suspected: fraudReasons.length > 0,
    fraud_reasons: fraudReasons,
    evidence_confidence: viewConfidence,
    notes: screening.view_detection?.evidence || ""
  };

  return {
    provider: "local-fast-vehicle-screen",
    version: VEHICLE_FAST_SCREEN_VERSION,
    evidence,
    photo_validity: {
      status: validityReasons.length ? "fail" : "pass",
      quality,
      vehicle_visible: vehicleVisible,
      fraud_suspected: fraudReasons.length > 0,
      retake_reasons: validityReasons
    },
    view_validation: {
      status: viewReasons.length ? "fail" : "pass",
      required_view: requiredView,
      detected_view: detectedView,
      retake_reasons: viewReasons
    },
    side_pair_validation: sidePairValidation,
    plate_validation: plateValidation,
    decision: {
      result: decisionResult,
      blocking: blockingReasons.length > 0,
      reason: decisionReasons.join("; ")
    },
    decision_table: buildFastDecisionTable({
      requiredView,
      detectedView,
      vehicleVisible,
      quality,
      validityStatus: validityReasons.length ? "fail" : "pass",
      viewStatus: viewReasons.length ? "fail" : "pass",
      plateValidation
    }),
    underwritingRules: {
      applied: true,
      mode: "fast_vehicle_photo_screen",
      finalRecommendation: decisionResult,
      flags: blockingReasons.length ? ["retake_required"] : []
    }
  };
}

export function applySidePairValidation(current = {}, other = {}) {
  const currentSlot = String(current.slot || "");
  const otherSlot = String(other.slot || "");
  const currentView = normalizeView(current.detected_view || current.view_detection?.detected_view || current.evidence?.detected_view || "");
  const otherView = normalizeView(other.detected_view || other.view_detection?.detected_view || other.evidence?.detected_view || "");
  const currentConfidence = clamp01(current.evidence_confidence ?? current.confidence ?? current.view_detection?.confidence ?? current.evidence?.evidence_confidence ?? 0);
  const otherConfidence = clamp01(other.evidence_confidence ?? other.confidence ?? other.view_detection?.confidence ?? other.evidence?.evidence_confidence ?? 0);

  if (!currentSlot || !otherSlot) {
    return { status: "unknown", result: "pending_pair", blocking: false, reason: "foto pasangan sisi belum lengkap" };
  }
  if (!isSideSlot(currentSlot) || !isSideSlot(otherSlot)) {
    return { status: "not_checked", result: "not_side_pair", blocking: false, reason: "pair validation hanya untuk slot kiri/kanan" };
  }
  if (!isDirectionalSide(currentView) || !isDirectionalSide(otherView)) {
    return {
      status: "unknown",
      result: "uncertain_side",
      blocking: false,
      reason: "salah satu foto sisi belum cukup yakin sebagai kiri/kanan"
    };
  }
  if (currentView === otherView) {
    return {
      status: "fail",
      result: "same_angle",
      blocking: true,
      reason: `foto ${currentSlot} dan ${otherSlot} terbaca angle sisi yang sama (${currentView})`
    };
  }
  return {
    status: "pass",
    result: "opposite_side",
    blocking: false,
    reason: `foto pasangan sisi berlawanan (${currentView} vs ${otherView})`,
    confidence: Math.min(currentConfidence, otherConfidence)
  };
}

export function applyFastVehiclePhotoSetValidation(photos = [], options = {}) {
  const photoResults = Array.isArray(photos) ? photos.map((photo) => ({ ...photo })) : [];
  const setFailures = [];
  const requiredSlots = normalizeRequiredSlots(options.requiredSlots);
  const requiresSidePair = requiredSlots.includes("leftView") || requiredSlots.includes("rightView");
  setFailures.push(...validateDuplicateSlotsInSet(photoResults));
  const missingMandatorySlotsFailure = validateMandatorySlotsInSet(photoResults, requiredSlots);
  if (missingMandatorySlotsFailure) setFailures.push(missingMandatorySlotsFailure);
  if (requiresSidePair) {
    const incompleteSidePairFailure = validateIncompleteSidePairInSet(photoResults);
    if (incompleteSidePairFailure) setFailures.push(incompleteSidePairFailure);
    const sidePairFailure = validateSidePairInSet(photoResults);
    if (sidePairFailure) setFailures.push(sidePairFailure);
  }

  for (const failure of setFailures) {
    for (const index of failure.photoIndexes) {
      const photo = photoResults[index];
      if (!photo) continue;
      const existingReason = photo.decision?.reason || "";
      photo.set_validation = {
        status: "fail",
        result: failure.result,
        blocking: true,
        reason: failure.reason
      };
      photo.decision = {
        ...(photo.decision || {}),
        result: "retake_photo",
        blocking: true,
        reason: [existingReason, failure.reason].filter(Boolean).join("; ")
      };
      photo.underwritingRules = {
        ...(photo.underwritingRules || {}),
        finalRecommendation: "retake_photo",
        flags: [...new Set([...(photo.underwritingRules?.flags || []), "set_validation_failed", "retake_required"])]
      };
    }
  }

  const setValidation = setFailures.length
    ? {
        status: "fail",
        result: "set_conflict",
        blocking: true,
        reason: setFailures.map((failure) => failure.reason).join("; "),
        failures: setFailures
      }
    : {
        status: "pass",
        result: "set_consistent",
        blocking: false,
        reason: "set foto konsisten untuk validasi batch",
        failures: []
      };

  const blockingReasons = [
    ...photoResults.filter((photo) => photo.decision?.blocking).map((photo) => `${photo.evidence?.slot || photo.fileId || "photo"}: ${photo.decision.reason}`),
    ...setFailures.map((failure) => failure.reason)
  ];
  return {
    photos: photoResults.map((photo) => ({
      set_validation: photo.set_validation || { status: "pass", result: "photo_consistent", blocking: false, reason: "foto konsisten dalam set" },
      ...photo
    })),
    set_validation: setValidation,
    decision: {
      result: blockingReasons.length ? "retake_photo" : "accept",
      blocking: blockingReasons.length > 0,
      reason: blockingReasons.length ? [...new Set(blockingReasons)].join("; ") : "semua foto valid dan konsisten dalam set"
    }
  };
}

function validateMandatorySlotsInSet(photos, requiredSlotsInput) {
  const requiredSlots = normalizeRequiredSlots(requiredSlotsInput);
  const present = new Set(photos.map((photo) => canonicalSlot(photo.evidence?.slot || photo.slot)).filter(Boolean));
  const missing = requiredSlots.filter((slot) => !present.has(slot));
  if (!missing.length) return null;

  return {
    status: "fail",
    result: "missing_mandatory_slots",
    blocking: true,
    reason: `slot wajib belum lengkap: ${missing.join(", ")}`,
    photoIndexes: photos.map((_photo, index) => index)
  };
}

function normalizeRequiredSlots(requiredSlotsInput) {
  return normalizeRequiredSlotsForSet(requiredSlotsInput);
}

export function normalizeRequiredSlotsForSet(requiredSlotsInput) {
  const rawSlots = Array.isArray(requiredSlotsInput) && requiredSlotsInput.length
    ? requiredSlotsInput
    : ["frontView", "backView", "leftView", "rightView"];
  return [...new Set(rawSlots.map(canonicalSlot).filter(Boolean))];
}

function validateIncompleteSidePairInSet(photos) {
  const sideIndexes = photos
    .map((photo, index) => ({ slot: canonicalSlot(photo.evidence?.slot || photo.slot), index }))
    .filter((item) => item.slot === "leftView" || item.slot === "rightView");
  const hasLeft = sideIndexes.some((item) => item.slot === "leftView");
  const hasRight = sideIndexes.some((item) => item.slot === "rightView");
  if (hasLeft === hasRight) return null;

  const missingSlot = hasLeft ? "rightView" : "leftView";
  return {
    status: "fail",
    result: "missing_side_pair",
    blocking: true,
    reason: `pasangan foto sisi belum lengkap: ${missingSlot} belum ada`,
    photoIndexes: sideIndexes.map((item) => item.index)
  };
}

function validateDuplicateSlotsInSet(photos) {
  const indexesBySlot = new Map();
  photos.forEach((photo, index) => {
    const slot = canonicalSlot(photo.evidence?.slot || photo.slot);
    if (!slot) return;
    const indexes = indexesBySlot.get(slot) || [];
    indexes.push(index);
    indexesBySlot.set(slot, indexes);
  });

  return [...indexesBySlot.entries()]
    .filter(([, indexes]) => indexes.length > 1)
    .map(([slot, indexes]) => ({
      status: "fail",
      result: "duplicate_slot",
      blocking: true,
      reason: `slot foto duplikat: ${slot}`,
      photoIndexes: indexes
    }));
}

function validateSidePairInSet(photos) {
  const leftIndex = photos.findIndex((photo) => canonicalSlot(photo.evidence?.slot || photo.slot) === "leftView");
  const rightIndex = photos.findIndex((photo) => canonicalSlot(photo.evidence?.slot || photo.slot) === "rightView");
  if (leftIndex < 0 || rightIndex < 0) return null;

  const left = photos[leftIndex];
  const right = photos[rightIndex];
  const pairValidation = applySidePairValidation(
    {
      slot: "rightView",
      detected_view: right.evidence?.detected_view || right.detected_view,
      evidence_confidence: right.evidence?.evidence_confidence ?? right.evidence_confidence
    },
    {
      slot: "leftView",
      detected_view: left.evidence?.detected_view || left.detected_view,
      evidence_confidence: left.evidence?.evidence_confidence ?? left.evidence_confidence
    }
  );
  if (pairValidation.status !== "fail") return null;
  return {
    status: "fail",
    result: pairValidation.result,
    blocking: true,
    reason: pairValidation.reason,
    photoIndexes: [leftIndex, rightIndex]
  };
}

export function canonicalFastSetSlot(slot = "") {
  const canonical = canonicalSlot(slot);
  const knownSlots = new Set([
    "frontView",
    "backView",
    "leftView",
    "rightView",
    "frontAngle",
    "sideFull",
    "dashboardView",
    "stnkView",
    "vinView",
    "speedometer"
  ]);
  return knownSlots.has(canonical) ? canonical : "";
}

function canonicalSlot(slot = "") {
  const normalized = normalizeView(slot);
  if (normalized === "left_view" || normalized === "leftview" || normalized === "left_side" || normalized === "left") return "leftView";
  if (normalized === "right_view" || normalized === "rightview" || normalized === "right_side" || normalized === "right") return "rightView";
  if (normalized === "front_view" || normalized === "frontview" || normalized === "front") return "frontView";
  if (normalized === "back_view" || normalized === "backview" || normalized === "back" || normalized === "rear_view" || normalized === "rear") return "backView";
  if (normalized === "front_angle") return "frontAngle";
  if (normalized === "side_full" || normalized === "sidefull" || normalized === "side") return "sideFull";
  if (normalized === "dashboard_view" || normalized === "dashboardview" || normalized === "dashboard" || normalized === "interior_dashboard") return "dashboardView";
  if (normalized === "stnk_view" || normalized === "stnkview" || normalized === "stnk" || normalized === "document") return "stnkView";
  if (normalized === "vin_view" || normalized === "vinview" || normalized === "vin") return "vinView";
  if (normalized === "speedometer" || normalized === "odometer") return "speedometer";
  return slot || "";
}

function getFastWorker({ executable }) {
  const key = executable;
  const existing = fastWorkers.get(key);
  if (existing && !existing.process.killed) return existing;

  const child = spawn(executable, ["-u", FAST_SCRIPT_PATH, "--serve-stdio", "--fast-screen"], {
    windowsHide: true,
    stdio: ["pipe", "pipe", "pipe"]
  });
  const worker = { process: child, pending: new Map(), buffer: "", stderr: "" };
  fastWorkers.set(key, worker);

  child.stdout.on("data", (chunk) => {
    worker.buffer += chunk.toString();
    let newlineIndex = worker.buffer.indexOf("\n");
    while (newlineIndex >= 0) {
      const line = worker.buffer.slice(0, newlineIndex).trim();
      worker.buffer = worker.buffer.slice(newlineIndex + 1);
      if (line) handleFastWorkerLine(worker, line);
      newlineIndex = worker.buffer.indexOf("\n");
    }
  });
  child.stderr.on("data", (chunk) => {
    worker.stderr += chunk.toString();
  });
  child.on("close", (code) => {
    for (const pending of worker.pending.values()) {
      pending.reject(new Error(worker.stderr || `Fast vehicle screen worker berhenti dengan exit code ${code}.`));
    }
    worker.pending.clear();
    fastWorkers.delete(key);
  });
  child.on("error", (error) => {
    for (const pending of worker.pending.values()) pending.reject(error);
    worker.pending.clear();
    fastWorkers.delete(key);
  });

  return worker;
}

function handleFastWorkerLine(worker, line) {
  let payload;
  try {
    payload = JSON.parse(line);
  } catch {
    return;
  }
  const id = payload.id;
  const pending = worker.pending.get(id);
  if (!pending) return;
  worker.pending.delete(id);
  if (payload.ok === false) pending.reject(new Error(payload.error || "Fast vehicle screen gagal."));
  else pending.resolve(payload);
}

function buildFastDecisionTable({ requiredView, detectedView, vehicleVisible, quality, validityStatus, viewStatus, plateValidation }) {
  return [
    {
      object: "Validitas Foto",
      input: "foto kendaraan",
      vision: vehicleVisible ? "kendaraan terlihat" : "kendaraan tidak terlihat",
      evidence: quality,
      result: validityStatus
    },
    {
      object: "View/Angle",
      input: requiredView,
      vision: detectedView,
      evidence: `slot ${requiredView}, foto terbaca ${detectedView}`,
      result: viewStatus
    },
    {
      object: "Nomor Polisi",
      input: plateValidation.input || "-",
      vision: plateValidation.vision || "-",
      evidence: plateValidation.reason || "-",
      result: plateValidation.status
    }
  ];
}

function detectFastFraudReasons(screening = {}) {
  const reasons = [];
  if (screening.screenshot_suspected || screening.screen_photo_suspected || screening.rephotograph_suspected) {
    reasons.push("indikasi foto layar/screenshot, wajib upload foto asli");
  }
  if (screening.fraud_suspected || screening.tamper_suspected) {
    reasons.push("indikasi fraud foto kendaraan");
  }
  const signals = [
    ...normalizeStringArray(screening.fraud_signals),
    ...normalizeStringArray(screening.quality_issues)
  ].map((item) => item.toLowerCase());
  if (signals.some((item) => /screen|screenshot|rephoto|display|monitor|foto_layar|layar/.test(item))) {
    reasons.push("indikasi foto layar/screenshot, wajib upload foto asli");
  }
  if (signals.some((item) => /fraud|tamper|edit|manipulat|spoof|duplicate/.test(item))) {
    reasons.push("indikasi fraud foto kendaraan");
  }
  return [...new Set(reasons)];
}

function validatePlate(requiredView, plateOcr, declaredData = {}) {
  const expected = normalizePlateNumber(declaredData.plateNumber || declaredData.licensePlate || "");
  const actual = normalizePlateNumber(plateOcr.normalized || plateOcr.text || "");
  const candidates = Array.isArray(plateOcr.candidates) ? plateOcr.candidates.map(normalizePlateNumber).filter(Boolean) : [];
  if (declaredData.plateValidationDisabled) {
    return { status: "not_required", input: expected, vision: actual, confidence: plateOcr.confidence || 0, reason: "OCR plat dinonaktifkan untuk mode screening cepat" };
  }
  if (!requiresPlate(requiredView)) {
    return { status: "not_required", input: expected, vision: actual, confidence: plateOcr.confidence || 0, reason: "plat nomor tidak wajib pada slot ini" };
  }
  if (!expected) {
    return { status: "fail", input: "", vision: actual, confidence: plateOcr.confidence || 0, reason: "nomor polisi input wajib diisi untuk slot wajib plat" };
  }
  if (!actual && !candidates.length) {
    return { status: "fail", input: expected, vision: "", confidence: plateOcr.confidence || 0, reason: `plat nomor input ${expected} tidak terbaca dari foto` };
  }
  const actualValues = [actual, ...candidates];
  const expectedComparable = normalizePlateForOcrCompare(expected);
  const comparableValues = actualValues.map(normalizePlateForOcrCompare);
  if (actualValues.includes(expected)) {
    return { status: "pass", input: expected, vision: actual, confidence: plateOcr.confidence || 0, reason: "nomor polisi cocok dengan OCR foto" };
  }
  if (expectedComparable && comparableValues.includes(expectedComparable)) {
    return { status: "pass", input: expected, vision: actual, confidence: plateOcr.confidence || 0, reason: "nomor polisi cocok setelah normalisasi karakter OCR mirip (0/O, 1/I, 5/S)" };
  }
  const expectedCore = plateCore(expected);
  const missingPrefixMatch = expectedCore && actualValues.some((item) => normalizePlateForOcrCompare(item) === normalizePlateForOcrCompare(expectedCore));
  if (missingPrefixMatch && (plateOcr.confidence || 0) >= 0.8) {
    return { status: "pass", input: expected, vision: actual, confidence: plateOcr.confidence || 0, reason: "angka dan suffix nomor polisi cocok; OCR hanya kehilangan prefix wilayah" };
  }
  const nearMatch = actualValues.some((item) => isNearPlateOcrMatch(expected, item));
  if (nearMatch && (plateOcr.confidence || 0) >= 0.8) {
    return { status: "pass", input: expected, vision: actual, confidence: plateOcr.confidence || 0, reason: "angka nomor polisi cocok dan suffix hanya berbeda 1 karakter OCR" };
  }
  if (expectedCore && actualValues.some((item) => plateCore(item) === expectedCore || item.endsWith(expectedCore))) {
    return { status: "partial_match", input: expected, vision: actual, confidence: plateOcr.confidence || 0, reason: `angka/suffix nomor polisi cocok, tetapi OCR kehilangan prefix wilayah (${actual || candidates[0]})` };
  }
  return { status: "fail", input: expected, vision: actual, confidence: plateOcr.confidence || 0, reason: `plat nomor input ${expected} tidak sama dengan hasil OCR ${actual || candidates[0] || "-"}` };
}

function normalizePlateOcr(value = {}) {
  const text = String(value.text || "").trim();
  const normalized = normalizePlateNumber(value.normalized || text);
  return {
    text,
    normalized,
    confidence: clamp01(value.confidence ?? 0),
    status: value.status || (normalized ? "read" : "unknown"),
    candidates: Array.isArray(value.candidates) ? value.candidates.map(normalizePlateNumber).filter(Boolean) : normalized ? [normalized] : [],
    evidence: String(value.evidence || "").trim()
  };
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item || "").trim()).filter(Boolean);
}

function normalizePlateNumber(value = "") {
  return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function plateCore(value = "") {
  const normalized = normalizePlateNumber(value);
  const match = normalized.match(/[0-9]{1,4}[A-Z]{1,3}$/);
  return match ? match[0] : "";
}

function normalizePlateForOcrCompare(value = "") {
  const normalized = normalizePlateNumber(value);
  const match = normalized.match(/^([A-Z]{0,2})([0-9]{1,4})([A-Z0-9]{0,3})$/);
  if (!match) return normalized;
  const [, prefix, digits, suffix] = match;
  return `${prefix}${digits}${suffix.replace(/0/g, "O").replace(/1/g, "I").replace(/2/g, "Z").replace(/5/g, "S").replace(/8/g, "B")}`;
}

function isNearPlateOcrMatch(expected = "", actual = "") {
  const expectedParts = splitPlate(expected);
  const actualParts = splitPlate(actual);
  if (!expectedParts || !actualParts) return false;
  if (expectedParts.digits !== actualParts.digits) return false;
  if (actualParts.prefix && expectedParts.prefix && actualParts.prefix !== expectedParts.prefix) return false;
  if (!expectedParts.suffix || !actualParts.suffix || expectedParts.suffix.length !== actualParts.suffix.length) return false;
  return hammingDistance(expectedParts.suffix, actualParts.suffix) === 1;
}

function splitPlate(value = "") {
  const normalized = normalizePlateNumber(value);
  const match = normalized.match(/^([A-Z]{0,2})([0-9]{1,4})([A-Z0-9]{1,3})$/);
  if (!match) return null;
  return { prefix: match[1], digits: match[2], suffix: normalizePlateForOcrCompare(match[3]) };
}

function hammingDistance(left, right) {
  if (left.length !== right.length) return Infinity;
  let distance = 0;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) distance += 1;
  }
  return distance;
}

function normalizeView(value = "") {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "unknown";
}

function isCompatibleView(required, detected) {
  if (required === detected) return true;
  if (required === "front" && detected === "front_angle") return true;
  if (required === "front_angle" && ["front", "left_side", "right_side"].includes(detected)) return true;
  if (required === "side" && ["left_side", "right_side"].includes(detected)) return true;
  if (required === "speedometer" && detected === "interior_dashboard") return true;
  return false;
}

function isSideSlot(slot = "") {
  return ["leftView", "rightView", "left_side", "right_side"].includes(String(slot || ""));
}

function isDirectionalSide(view = "") {
  return ["left_side", "right_side"].includes(normalizeView(view));
}

function requiresPlate(view) {
  return ["front", "rear", "front_angle"].includes(view);
}

function requiresConfirmedView(view) {
  return ["front", "rear", "left_side", "right_side", "front_angle", "side", "interior_dashboard", "speedometer", "vin"].includes(view);
}

function clamp01(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(1, number));
}
