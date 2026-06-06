import { spawn } from "node:child_process";
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { extname, join, resolve } from "node:path";

const DEFAULT_SOURCE_DIR = "D:\\OD SMEA\\OneDrive - Asuransi Jasa Indonesia\\AA Tasks\\2025-09-15 - Dokumen Penunjang Data Latih AI\\2025-09-16 - KBM";
const SOURCE_DIR = process.argv[2] || DEFAULT_SOURCE_DIR;
const OBJECT_NAME = process.argv[3] || "Avanza";
const API_URL = process.env.VEHICLE_VISION_API_URL || "http://127.0.0.1:18890/analyze-vehicle-photos";
const OUTPUT_DIR = resolve("output", "vehicle-real-kbm-review");
const CROP_DIR = resolve("output", "kbm-crops");

const slotPlanByObject = {
  Avanza: [
    "frontView",
    "frontView",
    "frontAngle",
    "rightView",
    "leftView",
    "backView",
    "backView",
    "leftView"
  ],
  Brio: [
    "frontView",
    "leftView",
    "frontAngle",
    "leftView",
    "frontView",
    "backView",
    "rightView",
    "leftView"
  ],
  Outlander: [
    "backView",
    "frontAngle",
    "backView",
    "backView",
    "leftView",
    "sideFull",
    "sideFull",
    "sideFull"
  ]
};

const expectedDamageByObject = {
  Outlander: {
    "Outlander (5).jpeg": [
      {
        part: "left_rear_door",
        type: "scratch",
        severity: "minor",
        confidence: 1,
        evidence: "Reviewer/user melihat kerusakan pada sisi kiri area pintu.",
        source: "reviewer_expected"
      },
      {
        part: "rear_left_fender",
        type: "scratch",
        severity: "minor",
        confidence: 1,
        evidence: "Reviewer/user melihat kerusakan pada sisi kiri area quarter panel.",
        source: "reviewer_expected"
      }
    ],
    "Outlander (5)-lower-side-crop.jpg": [
      {
        part: "left_rear_door",
        type: "scratch",
        severity: "minor",
        confidence: 1,
        evidence: "Reviewer/user melihat kerusakan pada sisi kiri area pintu.",
        source: "reviewer_expected"
      },
      {
        part: "rear_left_fender",
        type: "scratch",
        severity: "minor",
        confidence: 1,
        evidence: "Reviewer/user melihat kerusakan pada sisi kiri area quarter panel.",
        source: "reviewer_expected"
      }
    ]
  }
};

const mimeByExtension = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp"
};

function htmlEscape(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatMs(ms) {
  if (!Number.isFinite(ms)) return "-";
  return `${(ms / 1000).toFixed(1)}s`;
}

function numericSortKey(name) {
  const match = name.match(/\((\d+)\)/);
  return match ? Number(match[1]) : 9999;
}

async function imageToDataUrl(path) {
  const extension = extname(path).toLowerCase();
  const mime = mimeByExtension[extension];
  if (!mime) throw new Error(`Unsupported image extension: ${extension}`);
  const data = await readFile(path);
  return `data:${mime};base64,${data.toString("base64")}`;
}

function declaredDataFor(file, index) {
  const slotPlanByIndex = slotPlanByObject[OBJECT_NAME] || slotPlanByObject.Avanza;
  const slot = slotPlanByIndex[index] || "sideFull";
  return {
    slot,
    vehicleType: OBJECT_NAME === "Brio" ? "Honda Brio RS" : OBJECT_NAME === "Outlander" ? "Mitsubishi Outlander Sport" : "Toyota Avanza",
    plateNumber: OBJECT_NAME === "Brio" ? "DD 1241 NUL" : OBJECT_NAME === "Outlander" ? "B 1042 TJL" : "B 2595 SRZ",
    color: OBJECT_NAME === "Brio" ? "merah" : OBJECT_NAME === "Outlander" ? "putih" : "silver",
    productType: "motor_comprehensive",
    allowSideSwap: true,
    damageScreeningOnly: true,
    notes: `Real KBM dataset review - ${file}`
  };
}

function isSideSlot(slot) {
  return ["leftView", "rightView", "sideFull"].includes(slot);
}

async function makeLowerSideCrop(file) {
  await mkdir(CROP_DIR, { recursive: true });
  const input = join(SOURCE_DIR, file);
  const output = join(CROP_DIR, file.replace(/\.(jpe?g|png|webp)$/i, "-lower-side-crop.jpg"));
  await new Promise((resolveRun, rejectRun) => {
    const child = spawn("ffmpeg", [
      "-y",
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      input,
      "-vf",
      "crop=iw:ih*0.52:0:ih*0.38,scale='min(1800,iw)':-2",
      "-q:v",
      "3",
      output
    ], { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });

    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", rejectRun);
    child.on("close", (code) => {
      if (code === 0) resolveRun();
      else rejectRun(new Error(stderr || `ffmpeg crop failed with code ${code}`));
    });
  });
  return output;
}

async function analyzePhotos(files) {
  const started = Date.now();
  const photos = [];
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const imagePath = join(SOURCE_DIR, file);
    const declaredData = declaredDataFor(file, index);
    photos.push({
      fileId: file,
      sourcePath: imagePath,
      declaredData,
      imageDataUrl: await imageToDataUrl(imagePath)
    });

    if (isSideSlot(declaredData.slot)) {
      const cropPath = await makeLowerSideCrop(file);
      const cropFile = cropPath.split(/[\\/]/).pop();
      await mkdir(join("output", "kbm-samples"), { recursive: true });
      await writeFile(join("output", "kbm-samples", cropFile), await readFile(cropPath));
      photos.push({
        fileId: `${file}__lower_side_crop`,
        sourcePath: cropPath,
        declaredData: {
          ...declaredData,
          slot: "sideDamageCrop",
          requiredView: "side",
          notes: `Damage-focused lower side crop from ${file}. Fokus pada pintu bawah, pintu belakang, rocker/side skirt, dan fender bawah.`
        },
        imageDataUrl: await imageToDataUrl(cropPath),
        displayFile: cropFile
      });
    }
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      photos,
      forceRefresh: false
    })
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`${response.status} ${payload?.message || response.statusText}`);
  }

  const totalElapsed = Date.now() - started;
  const resultsByFileId = new Map((payload.photos || []).map((item) => [item.fileId, item]));
  return photos.map((photo) => {
    const file = photo.displayFile || photo.fileId;
    const result = resultsByFileId.get(photo.fileId);
    if (!result) return null;
    const expectedDamage = expectedDamageByObject[OBJECT_NAME]?.[file] || [];
    return {
      file,
      slot: photo.declaredData.slot,
      sourcePath: photo.sourcePath,
      wallElapsedMs: totalElapsed,
      batchElapsedMs: totalElapsed,
      result,
      expectedDamage
    };
  }).filter(Boolean);
}

function renderHtml({ objectName, sourceDir, rows, generatedAt }) {
  const totalMs = rows.some((row) => row.batchElapsedMs)
    ? Math.max(...rows.map((row) => row.batchElapsedMs || 0))
    : rows.reduce((sum, row) => sum + (row.wallElapsedMs || 0), 0);
  const blocking = rows.filter((row) => row.result?.decision?.blocking).length;
  const manual = rows.filter((row) => row.result?.decision?.result === "manual_survey").length;
  const retake = rows.filter((row) => row.result?.decision?.result === "retake_photo").length;

  const rowHtml = rows.map((row) => {
    const evidence = row.result?.evidence || {};
    const decision = row.result?.decision || {};
    const validity = row.result?.photo_validity || {};
    const view = row.result?.view_validation || {};
    const damage = row.result?.damage_assessment || {};
    const expectedDamage = row.expectedDamage || [];
    const imageSrc = `../kbm-samples/${encodeURIComponent(row.file)}`;
    const damages = Array.isArray(damage.damages) && damage.damages.length
      ? damage.damages.map((item) => `${item.part || "-"}: ${item.type || "-"} (${item.severity || "-"}, conf ${item.confidence ?? "-"})<br><small>${htmlEscape(item.evidence || "")}</small>`).join("<br>")
      : "Tidak ada damage jelas";
    const suspected = Array.isArray(damage.ignored_damages) && damage.ignored_damages.length
      ? damage.ignored_damages.map((item) => `${item.part || "-"}: ${item.type || "-"} (${item.severity || "-"}, conf ${item.confidence ?? "-"})<br><small>${htmlEscape(item.evidence || "")}</small>`).join("<br>")
      : "-";
    const expected = expectedDamage.length
      ? expectedDamage.map((item) => `${item.part || "-"}: ${item.type || "-"} (${item.severity || "-"})<br><small>${htmlEscape(item.evidence || "")}</small>`).join("<br>")
      : "-";
    const missStatus = expectedDamage.length && !(Array.isArray(damage.damages) && damage.damages.length) ? "MISS" : expectedDamage.length ? "HIT/PARTIAL" : "-";

    return `<tr>
      <td><img src="${imageSrc}" alt="${htmlEscape(row.file)}"><div class="file">${htmlEscape(row.file)}</div></td>
      <td>${htmlEscape(row.slot)}</td>
      <td>${htmlEscape(view.required_view || evidence.required_view || "-")}</td>
      <td>${htmlEscape(view.detected_view || evidence.detected_view || "-")}</td>
      <td>${htmlEscape(String(validity.status || "-").toUpperCase())}<br><small>${htmlEscape((validity.retake_reasons || validity.reasons || []).join("; "))}</small></td>
      <td>${damages}</td>
      <td>${suspected}</td>
      <td>${expected}</td>
      <td><strong>${missStatus}</strong></td>
      <td><strong>${htmlEscape(decision.result || "-")}</strong><br><small>${htmlEscape(decision.reason || "")}</small></td>
      <td>${formatMs(row.wallElapsedMs)}<br><small>service ${formatMs(row.result?.elapsedMs)}</small></td>
    </tr>`;
  }).join("\n");

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>KBM Real Review - ${htmlEscape(objectName)}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 24px; color: #111827; background: #f8fafc; }
    h1 { margin: 0 0 8px; font-size: 24px; }
    .meta { color: #64748b; margin-bottom: 18px; }
    .summary { display: grid; grid-template-columns: repeat(4, minmax(120px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .metric { background: white; border: 1px solid #dbe4ef; border-radius: 8px; padding: 12px; }
    .metric strong { display: block; font-size: 22px; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; background: white; border: 1px solid #dbe4ef; }
    th, td { text-align: left; vertical-align: top; padding: 10px; border-bottom: 1px solid #e5edf5; font-size: 13px; }
    th { background: #eef4fb; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; }
    img { width: 160px; height: 110px; object-fit: cover; border-radius: 6px; border: 1px solid #dbe4ef; }
    small, .file { color: #64748b; }
    .file { margin-top: 6px; font-size: 12px; }
  </style>
</head>
<body>
  <h1>KBM Real Review - ${htmlEscape(objectName)}</h1>
  <div class="meta">Sumber: ${htmlEscape(sourceDir)}<br>Dibuat: ${htmlEscape(generatedAt)}</div>
  <div class="summary">
    <div class="metric">Foto diuji<strong>${rows.length}</strong></div>
    <div class="metric">Retake blocking<strong>${retake}</strong></div>
    <div class="metric">Manual survey<strong>${manual}</strong></div>
    <div class="metric">Total wall time<strong>${formatMs(totalMs)}</strong></div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Foto</th>
        <th>Input Slot</th>
        <th>Required View</th>
        <th>Vision View</th>
        <th>Validitas</th>
        <th>Damage Evidence</th>
        <th>Suspected/Low Confidence</th>
        <th>Expected/Reviewer</th>
        <th>Model Miss</th>
        <th>Result</th>
        <th>Waktu</th>
      </tr>
    </thead>
    <tbody>${rowHtml}</tbody>
  </table>
</body>
</html>`;
}

async function copyImages(files) {
  const sampleDir = join("output", "kbm-samples");
  await mkdir(sampleDir, { recursive: true });
  await Promise.all(files.map(async (file) => {
    const source = await readFile(join(SOURCE_DIR, file));
    await writeFile(join(sampleDir, file), source);
  }));
  try {
    const cropFiles = await readdir(CROP_DIR);
    await Promise.all(cropFiles.filter((file) => file.endsWith(".jpg")).map(async (file) => {
      const source = await readFile(join(CROP_DIR, file));
      await writeFile(join(sampleDir, file), source);
    }));
  } catch {}
}

async function main() {
  const files = (await readdir(SOURCE_DIR))
    .filter((name) => name.toLowerCase().startsWith(OBJECT_NAME.toLowerCase()))
    .filter((name) => mimeByExtension[extname(name).toLowerCase()])
    .sort((a, b) => numericSortKey(a) - numericSortKey(b));

  if (!files.length) throw new Error(`No images found for object "${OBJECT_NAME}" in ${SOURCE_DIR}`);
  await mkdir(OUTPUT_DIR, { recursive: true });
  await copyImages(files);

  console.log(`Analyzing ${files.length} photos in one batch request`);
  const rows = await analyzePhotos(files);

  const generatedAt = new Date().toISOString();
  const review = {
    objectName: OBJECT_NAME,
    sourceDir: SOURCE_DIR,
    generatedAt,
    apiUrl: API_URL,
    rows
  };
  await writeFile(join(OUTPUT_DIR, `${OBJECT_NAME.toLowerCase()}-review.json`), JSON.stringify(review, null, 2), "utf8");
  await writeFile(join(OUTPUT_DIR, `${OBJECT_NAME.toLowerCase()}-review.html`), renderHtml({ objectName: OBJECT_NAME, sourceDir: SOURCE_DIR, rows, generatedAt }), "utf8");
  console.log(`Saved ${join(OUTPUT_DIR, `${OBJECT_NAME.toLowerCase()}-review.html`)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
