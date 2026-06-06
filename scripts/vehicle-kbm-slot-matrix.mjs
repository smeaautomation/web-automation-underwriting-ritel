import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { readdir } from "node:fs/promises";
import { applyFastVehicleScreenRules, closeFastVehicleScreenWorkers, runFastVehicleScreen } from "./vehicle-fast-screen.mjs";
import { requiredViewForSlot } from "./vehicle-damage-rules.mjs";

const SOURCE_DIR = process.argv[2] || "D:\\OD SMEA\\OneDrive - Asuransi Jasa Indonesia\\Automation\\OCR Engine\\2025-09-15 - Dokumen Penunjang Data Latih AI\\2025-09-16 - KBM";
const OUTPUT_DIR = process.argv[3] || join(process.cwd(), "output");
const SLOTS = ["frontView", "backView", "leftView", "rightView", "frontAngle", "sideFull"];
const PLATE_REQUIRED_VIEWS = new Set(["front", "rear", "front_angle"]);
const PROBE_PLATE = "ZZ9999ZZZ";
const TIMEOUT_MS = Number(process.env.VEHICLE_KBM_MATRIX_TIMEOUT_MS || 70000);
const RESUME_PATH = process.env.VEHICLE_KBM_MATRIX_RESUME || "";

function vehicleNameFor(fileName) {
  return basename(fileName).replace(/\s*\(\d+\)\.[^.]+$/i, "");
}

function isImage(fileName) {
  return /\.(jpe?g|png|webp)$/i.test(fileName);
}

function normalizeResultRow(row, plateByVehicle) {
  const requiredView = requiredViewForSlot(row.slot);
  const plateNumber = PLATE_REQUIRED_VIEWS.has(requiredView) ? (plateByVehicle[row.vehicle] || "") : "";
  const ruled = applyFastVehicleScreenRules(row.screening, {
    slot: row.slot,
    vehicleType: "Mobil Penumpang",
    plateNumber
  });
  return {
    ...row,
    inferredPlate: plateNumber,
    result: ruled.decision.result,
    blocking: ruled.decision.blocking,
    reason: ruled.decision.reason,
    photoValidity: ruled.photo_validity.status,
    viewStatus: ruled.view_validation.status,
    plateStatus: ruled.plate_validation.status,
    detectedView: ruled.evidence.detected_view,
    ocr: ruled.evidence.plate_ocr.normalized || "",
    ocrStatus: ruled.evidence.plate_ocr.status || "unknown",
    ocrCandidates: ruled.evidence.plate_ocr.candidates || [],
    modelElapsedMs: row.screening.elapsedMs || 0,
    evidence: ruled.evidence.notes || ""
  };
}

function inferPlates(rows) {
  const votes = {};
  for (const row of rows) {
    const plateOcr = row.screening.plate_ocr || {};
    const values = [
      plateOcr.normalized,
      ...(Array.isArray(plateOcr.candidates) ? plateOcr.candidates : [])
    ].filter(Boolean);
    if (!votes[row.vehicle]) votes[row.vehicle] = new Map();
    for (const value of values) {
      if (!/^[A-Z]{1,2}\d{1,4}[A-Z0-9]{1,3}$/.test(value)) continue;
      if (value.length < 6 || value.length > 9) continue;
      votes[row.vehicle].set(value, (votes[row.vehicle].get(value) || 0) + (value === plateOcr.normalized ? 3 : 1));
    }
  }

  const plateByVehicle = {};
  const voteDetails = {};
  for (const [vehicle, map] of Object.entries(votes)) {
    const ranked = [...map.entries()].sort((a, b) => b[1] - a[1]);
    voteDetails[vehicle] = ranked.map(([plate, score]) => ({ plate, score }));
    plateByVehicle[vehicle] = ranked[0]?.[0] || "";
  }
  return { plateByVehicle, voteDetails };
}

function bestInferredPlateFor(rows, vehicle) {
  return inferPlates(rows).plateByVehicle[vehicle] || "";
}

function summarize(rows) {
  const bySlot = {};
  const byVehicle = {};
  for (const row of rows) {
    bySlot[row.slot] ||= { total: 0, accept: 0, retake_photo: 0, manual_survey: 0, ocrRead: 0, avgModelElapsedMs: 0 };
    bySlot[row.slot].total += 1;
    bySlot[row.slot][row.result] = (bySlot[row.slot][row.result] || 0) + 1;
    bySlot[row.slot].ocrRead += row.ocrStatus === "read" ? 1 : 0;
    bySlot[row.slot].avgModelElapsedMs += row.modelElapsedMs || 0;

    byVehicle[row.vehicle] ||= { total: 0, accept: 0, retake_photo: 0, manual_survey: 0 };
    byVehicle[row.vehicle].total += 1;
    byVehicle[row.vehicle][row.result] = (byVehicle[row.vehicle][row.result] || 0) + 1;
  }
  for (const slot of Object.keys(bySlot)) {
    bySlot[slot].avgModelElapsedMs = Math.round(bySlot[slot].avgModelElapsedMs / Math.max(1, bySlot[slot].total));
  }
  return { bySlot, byVehicle };
}

function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(rows) {
  const headers = [
    "vehicle",
    "file",
    "slot",
    "inferredPlate",
    "result",
    "detectedView",
    "viewStatus",
    "ocr",
    "ocrStatus",
    "plateStatus",
    "modelElapsedMs",
    "reason"
  ];
  return [
    headers.join(","),
    ...rows.map((row) => headers.map((key) => csvEscape(row[key])).join(","))
  ].join("\r\n");
}

async function writeSnapshot({ jsonPath, csvPath, rows, files, startedAt }) {
  const { plateByVehicle, voteDetails } = inferPlates(rows);
  const normalizedRows = rows.map((row) => normalizeResultRow(row, plateByVehicle));
  const payload = {
    sourceDir: SOURCE_DIR,
    generatedAt: new Date().toISOString(),
    totalPhotos: files.length,
    totalRows: normalizedRows.length,
    expectedRows: files.length * SLOTS.length,
    slots: SLOTS,
    complete: normalizedRows.length === files.length * SLOTS.length,
    elapsedMs: Date.now() - startedAt,
    plateByVehicle,
    voteDetails,
    summary: summarize(normalizedRows),
    rows: normalizedRows
  };
  await writeFile(jsonPath, JSON.stringify(payload, null, 2));
  await writeFile(csvPath, toCsv(normalizedRows));
  return payload;
}

async function main() {
  if (!existsSync(SOURCE_DIR)) throw new Error(`Source dir not found: ${SOURCE_DIR}`);
  await mkdir(OUTPUT_DIR, { recursive: true });

  const files = (await readdir(SOURCE_DIR))
    .filter(isImage)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const resumePayload = RESUME_PATH && existsSync(RESUME_PATH)
    ? JSON.parse(readFileSync(RESUME_PATH, "utf8"))
    : null;
  const rawRows = Array.isArray(resumePayload?.rows) ? [...resumePayload.rows] : [];
  const completedKeys = new Set(rawRows.map((row) => `${row.file}\t${row.slot}`));
  const startedAt = Date.now();
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const jsonPath = resumePayload ? RESUME_PATH : join(OUTPUT_DIR, `vehicle-kbm-slot-matrix-${stamp}.json`);
  const csvPath = resumePayload ? RESUME_PATH.replace(/\.json$/i, ".csv") : join(OUTPUT_DIR, `vehicle-kbm-slot-matrix-${stamp}.csv`);
  let index = 0;
  const total = files.length * SLOTS.length;

  for (const file of files) {
    const imagePath = join(SOURCE_DIR, file);
    const vehicle = vehicleNameFor(file);
    for (const slot of SLOTS) {
      index += 1;
      const completedKey = `${file}\t${slot}`;
      if (completedKeys.has(completedKey)) continue;
      const requiredView = requiredViewForSlot(slot);
      const plateRequired = PLATE_REQUIRED_VIEWS.has(requiredView);
      const livePlate = plateRequired ? bestInferredPlateFor(rawRows, vehicle) : "";
      const rowStartedAt = Date.now();
      process.stdout.write(`[${index}/${total}] ${file} -> ${slot}${livePlate ? ` (${livePlate})` : ""} ... `);
      try {
        const screening = await runFastVehicleScreen({
          imagePath,
          plateOcr: plateRequired,
          expectedView: requiredView,
          expectedPlate: plateRequired ? (livePlate || PROBE_PLATE) : "",
          timeoutMs: TIMEOUT_MS
        });
        rawRows.push({
          vehicle,
          file,
          imagePath,
          slot,
          requiredView,
          wallMs: Date.now() - rowStartedAt,
          screening
        });
        process.stdout.write(`${screening.view_detection?.detected_view || "unknown"} / ${screening.plate_ocr?.normalized || "-"} / ${screening.elapsedMs || 0}ms\n`);
      } catch (error) {
        closeFastVehicleScreenWorkers();
        rawRows.push({
          vehicle,
          file,
          imagePath,
          slot,
          requiredView,
          wallMs: Date.now() - rowStartedAt,
          error: error.message || String(error),
          screening: {
            view_detection: { detected_view: "error", confidence: 0, evidence: error.message || String(error) },
            plate_ocr: { status: "unknown", normalized: "", candidates: [], confidence: 0, evidence: error.message || String(error) },
            elapsedMs: 0
          }
        });
        process.stdout.write(`ERROR ${error.message || error}\n`);
      }
      await writeSnapshot({ jsonPath, csvPath, rows: rawRows, files, startedAt });
    }
  }

  const payload = await writeSnapshot({ jsonPath, csvPath, rows: rawRows, files, startedAt });

  console.log(JSON.stringify({
    jsonPath,
    csvPath,
    totalPhotos: files.length,
    totalRows: rows.length,
    elapsedMs: payload.elapsedMs,
    plateByVehicle,
    summary
  }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => closeFastVehicleScreenWorkers());
