import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { applyFastVehicleScreenRules, runFastVehicleScreen } from "./vehicle-fast-screen.mjs";
import { requiredViewForSlot } from "./vehicle-damage-rules.mjs";

const SOURCE_DIR = "D:\\OD SMEA\\OneDrive - Asuransi Jasa Indonesia\\AA Tasks\\2025-09-15 - Dokumen Penunjang Data Latih AI\\2025-09-16 - KBM";
const SLOTS = ["frontView", "backView", "rightView", "leftView", "dashboardView", "vinView", "frontAngle", "sideFull", "speedometer"];
const PLATES = {
  Avanza: "B2595SRZ",
  Brio: "DD1241NUL",
  Camry: "B1586SAS",
  HRV: "B1520DFC",
  "Innova Reborn": "B2737SRY",
  "Innova Zenix": "B1035DOT",
  Outlander: "B1042TJL",
  Rush: "B2322SRY",
  "Rush 2": "B2854SRX",
  Veloz: "B1907DZY"
};

const type = readArg("--type");
if (!type) {
  console.error("Usage: node scripts/vehicle-root-type-matrix.mjs --type \"Avanza\"");
  process.exit(2);
}

const plate = readArg("--plate") || PLATES[type] || "";
const names = await readdir(SOURCE_DIR);
const files = names
  .filter((name) => new RegExp(`^${escapeRegExp(type)} \\([0-9]+\\)\\.(jpe?g|png)$`, "i").test(name))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

const rows = [];
for (const file of files) {
  const imagePath = join(SOURCE_DIR, file);
  const profiles = {};
  profiles.front = await timedScreen({
    imagePath,
    plateOcr: true,
    expectedView: "front",
    expectedPlate: plate
  });
  const cachedPlateOcr = profiles.front.screening.plate_ocr || {};
  profiles.rear = await timedScreen({
    imagePath,
    plateOcr: true,
    cachedPlateOcr,
    expectedView: "rear",
    expectedPlate: plate
  });
  profiles.frontAngle = await timedScreen({
    imagePath,
    plateOcr: true,
    cachedPlateOcr,
    expectedView: "front_angle",
    expectedPlate: plate
  });

  const plateWasRead = Boolean(cachedPlateOcr.normalized);
  if (!plateWasRead) {
    profiles.side = await timedScreen({
      imagePath,
      plateOcr: true,
      cachedPlateOcr,
      expectedView: "side",
      expectedPlate: plate
    });
  }

  for (const slot of SLOTS) {
    const requiredView = requiredViewForSlot(slot);
    const profile = profileForSlot(slot, profiles, plateWasRead);
    const screening = profile.screening;
    const result = applyFastVehicleScreenRules(screening, { slot, requiredView, plateNumber: plate });
    rows.push({
      type,
      file,
      slot,
      decision: result.decision.result,
      detected_view: result.evidence.detected_view,
      plate: result.evidence.plate_ocr.normalized,
      plate_status: result.plate_validation.status,
      ms: profile.ms,
      profile: profile.name,
      error: profile.error || screening.error || ""
    });
  }
}

const byFile = files.map((file) => {
  const fileRows = rows.filter((row) => row.file === file);
  const accepts = fileRows
    .filter((row) => row.decision === "accept")
    .map((row) => `${row.slot}:${row.detected_view}`);
  const redFlags = [];
  if (accepts.some((item) => /dashboardView|vinView|speedometer/.test(item))) redFlags.push("interior_slot_accept");
  if (!accepts.length) redFlags.push("no_accept");
  if (accepts.length > 3) redFlags.push("too_many_accepts");
  if (fileRows.some((row) => row.error)) redFlags.push("profile_error");
  return {
    file,
    accepts,
    redFlags,
    maxMs: Math.max(...fileRows.map((row) => row.ms))
  };
});

const slow = rows.filter((row) => row.ms > 10000);
const errors = rows.filter((row) => row.error);
const redFlagFiles = byFile.filter((item) => item.redFlags.length);

console.log(JSON.stringify({
  type,
  plate,
  files: files.length,
  checks: rows.length,
  byFile,
  redFlagFiles,
  slow,
  errors,
  maxMs: rows.length ? Math.max(...rows.map((row) => row.ms)) : 0
}, null, 2));
process.exit(0);

function readArg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : "";
}

async function timedScreen(options) {
  const started = Date.now();
  let screening;
  let error = "";
  try {
    screening = await runFastVehicleScreen({ ...options, timeoutMs: 30000 });
  } catch (exc) {
    error = exc?.message || String(exc);
    screening = {
      ok: false,
      view_detection: {
        detected_view: "unknown",
        confidence: 0,
        evidence: error
      },
      plate_ocr: {
        text: "",
        normalized: "",
        confidence: 0,
        status: "unknown",
        candidates: [],
        evidence: error
      },
      error
    };
  }
  return {
    name: options.expectedView,
    screening,
    ms: Date.now() - started,
    error
  };
}

function profileForSlot(slot, profiles, plateWasRead) {
  if (slot === "frontView") return profiles.front;
  if (slot === "backView") return profiles.rear;
  if (slot === "frontAngle") return profiles.frontAngle;
  if (!plateWasRead && profiles.side) return { ...profiles.side, name: "side_cached" };
  const rearDetected = profiles.rear.screening.view_detection?.detected_view === "rear";
  return {
    ...(rearDetected ? profiles.rear : profiles.front),
    name: rearDetected ? "rear_cached" : "front_cached"
  };
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
