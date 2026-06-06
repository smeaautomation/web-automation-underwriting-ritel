#!/usr/bin/env node
import { createReadStream, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { extractIndonesianPlateNumber } from "./vehicle-angle-review-server.mjs";

const args = parseArgs(process.argv.slice(2));
if (!args.input || !args.outputJson) {
  console.error("Usage: node scripts/vehicle-plate-ocr-postprocess.mjs --input raw.jsonl --output-json result.json [--output-csv result.csv]");
  process.exit(2);
}

const inputPath = resolve(args.input);
const outputJsonPath = resolve(args.outputJson);
const outputCsvPath = args.outputCsv ? resolve(args.outputCsv) : "";
const records = [];

const reader = createInterface({
  input: createReadStream(inputPath, { encoding: "utf-8" }),
  crlfDelay: Infinity
});

for await (const line of reader) {
  if (!line.trim()) continue;
  const raw = JSON.parse(line);
  const plate = raw.ok ? extractIndonesianPlateNumber(raw.lines || []) : {
    status: "error",
    normalized: "",
    source_text: "",
    confidence: null,
    candidates: []
  };
  records.push({
    id: raw.id || "",
    dataset: raw.dataset || "",
    file_name: raw.file_name || "",
    original_file_path: raw.original_file_path || "",
    image_path: raw.image_path || "",
    proposed_label: raw.proposed_label || "",
    model_angle_class: raw.model_angle_class || "",
    angle_degrees: raw.angle_degrees ?? "",
    ocr_ok: Boolean(raw.ok),
    ocr_error: raw.error || "",
    raw_text: raw.raw_text || "",
    line_count: Array.isArray(raw.lines) ? raw.lines.length : 0,
    elapsed_ms: raw.elapsed_ms ?? "",
    plate_status: plate.status,
    plate_number: plate.normalized,
    plate_source_text: plate.source_text,
    plate_confidence: plate.confidence,
    plate_candidates: plate.candidates || []
  });
}

const summary = summarize(records);
mkdirSync(dirname(outputJsonPath), { recursive: true });
writeFileSync(outputJsonPath, JSON.stringify({ created_at: new Date().toISOString(), summary, records }, null, 2), "utf-8");
if (outputCsvPath) {
  mkdirSync(dirname(outputCsvPath), { recursive: true });
  writeFileSync(outputCsvPath, recordsToCsv(records), "utf-8");
}
console.log(JSON.stringify({ ok: true, summary, output_json: outputJsonPath, output_csv: outputCsvPath || null }, null, 2));

function parseArgs(values) {
  const result = {};
  for (let index = 0; index < values.length; index += 1) {
    const key = values[index];
    const value = values[index + 1];
    if (key === "--input") {
      result.input = value;
      index += 1;
    } else if (key === "--output-json") {
      result.outputJson = value;
      index += 1;
    } else if (key === "--output-csv") {
      result.outputCsv = value;
      index += 1;
    }
  }
  return result;
}

function summarize(records) {
  const summary = {
    total: records.length,
    ocr_ok: 0,
    ocr_error: 0,
    plate_found: 0,
    plate_needs_review: 0,
    plate_not_found: 0,
    avg_elapsed_ms: 0,
    by_dataset: {},
    by_angle: {}
  };
  let elapsedTotal = 0;
  let elapsedCount = 0;
  for (const record of records) {
    if (record.ocr_ok) summary.ocr_ok += 1;
    else summary.ocr_error += 1;
    if (record.plate_status === "found") summary.plate_found += 1;
    else if (record.plate_status === "needs_review") summary.plate_needs_review += 1;
    else summary.plate_not_found += 1;
    const elapsed = Number(record.elapsed_ms);
    if (Number.isFinite(elapsed)) {
      elapsedTotal += elapsed;
      elapsedCount += 1;
    }
    incrementBucket(summary.by_dataset, record.dataset || "-");
    incrementBucket(summary.by_angle, record.proposed_label || "-");
  }
  summary.avg_elapsed_ms = elapsedCount ? Math.round(elapsedTotal / elapsedCount) : 0;
  summary.plate_found_percent = summary.total ? Math.round((summary.plate_found / summary.total) * 10000) / 100 : 0;
  summary.plate_candidate_percent = summary.total ? Math.round(((summary.plate_found + summary.plate_needs_review) / summary.total) * 10000) / 100 : 0;
  return summary;
}

function incrementBucket(bucket, key) {
  bucket[key] = (bucket[key] || 0) + 1;
}

function recordsToCsv(records) {
  const columns = [
    "id",
    "dataset",
    "file_name",
    "proposed_label",
    "model_angle_class",
    "angle_degrees",
    "ocr_ok",
    "plate_status",
    "plate_number",
    "plate_confidence",
    "elapsed_ms",
    "plate_source_text",
    "raw_text",
    "original_file_path",
    "image_path",
    "ocr_error"
  ];
  return [
    columns.join(","),
    ...records.map((record) => columns.map((column) => csvCell(record[column])).join(","))
  ].join("\n");
}

function csvCell(value) {
  const text = value == null ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
