import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const datasetId = "jasindo-properti-2025";
const DATASET_DIR = join("output", "vision-eval-images", datasetId);
const DATASET_PATH = join(DATASET_DIR, "dataset.json");
const OBJECTS_PATH = join(DATASET_DIR, "objects.json");

function objectNameFromSource(sourceName = "") {
  return sourceName
    .replace(/\.[^.]+$/i, "")
    .replace(/\s*\(\d+\)\s*$/i, "")
    .trim();
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function expectedOccupancyFromObject(objectName = "") {
  const text = objectName.toLowerCase();
  if (text.includes("bengkel")) return "Bengkel";
  if (text.includes("gereja")) return "Gereja";
  if (text.includes("kantor")) return "Kantor";
  if (text.includes("masjid")) return "Masjid";
  if (text.includes("ruko")) return "Ruko";
  if (text.includes("rumah kost") || text.includes("rumah kos")) return "Rumah kos";
  if (text.includes("rumah makan")) return "Rumah makan";
  if (text.includes("rumah tinggal")) return "Rumah tinggal";
  if (text.includes("sekolah")) return "Sekolah";
  if (text.includes("spbu")) return "SPBU";
  return "Unknown";
}

function declaredOccupancyFromExpected(expectedOccupancy) {
  const map = {
    "Rumah tinggal": "Rumah tinggal",
    "Rumah kos": "Rumah kos",
    "Ruko": "Toko",
    "Rumah makan": "Toko",
    "Bengkel": "Toko",
    "SPBU": "Toko",
    "Kantor": "Kantor",
    "Gereja": "Kantor",
    "Masjid": "Kantor",
    "Sekolah": "Kantor"
  };
  return map[expectedOccupancy] || "unknown";
}

function buildObjectRecord(objectName, photos) {
  const expectedOccupancy = expectedOccupancyFromObject(objectName);
  return {
    objectId: slugify(objectName),
    objectName,
    expectedOccupancy,
    declaredOccupancy: declaredOccupancyFromExpected(expectedOccupancy),
    declaredConstructionClass: "Kelas 1",
    expectedConstructionClass: "unknown",
    photoCount: photos.length,
    photos: photos.sort((a, b) => a.sourceName.localeCompare(b.sourceName)).map((item) => ({
      id: item.id,
      sourceName: item.sourceName,
      localFile: item.localFile,
      relativePath: item.relativePath,
      bytes: item.bytes
    })),
    manualLabel: null,
    objectVisionResult: null
  };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildIndexHtml(objects) {
  const cards = objects.map((object) => `
      <article class="card">
        <div class="strip">
          ${object.photos.slice(0, 4).map((photo) => `<img src="/${escapeHtml(photo.relativePath)}" alt="${escapeHtml(photo.sourceName)}">`).join("")}
        </div>
        <div class="body">
          <h2>${escapeHtml(object.objectName)}</h2>
          <table>
            <tr><th>Expected</th><td>${escapeHtml(object.expectedOccupancy)}</td></tr>
            <tr><th>Input POC</th><td>${escapeHtml(object.declaredOccupancy)} / ${escapeHtml(object.declaredConstructionClass)}</td></tr>
            <tr><th>Foto</th><td>${object.photoCount}</td></tr>
          </table>
        </div>
      </article>`).join("\n");

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Jasindo Properti Object Dataset</title>
  <style>
    :root { font-family: Inter, Arial, sans-serif; color: #102033; background: #f4f7fb; }
    body { margin: 0; padding: 28px; }
    header { max-width: 1220px; margin: 0 auto 18px; }
    h1 { margin: 0 0 8px; font-size: 26px; }
    p { margin: 0 0 6px; color: #53657c; }
    .grid { max-width: 1220px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 14px; }
    .card { overflow: hidden; border: 1px solid #d9e2ef; border-radius: 8px; background: #fff; }
    .strip { display: grid; grid-template-columns: repeat(2, 1fr); gap: 2px; background: #e2e8f0; }
    img { display: block; width: 100%; height: 140px; object-fit: cover; background: #e9eef5; }
    .body { padding: 14px; }
    h2 { margin: 0 0 10px; font-size: 18px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { border-top: 1px solid #edf1f7; padding: 7px 0; text-align: left; vertical-align: top; }
    th { width: 92px; color: #53657c; font-weight: 700; }
  </style>
</head>
<body>
  <header>
    <h1>Jasindo Properti Object Dataset</h1>
    <p>Object-level dataset: beberapa foto/angle digabung menjadi satu objek risiko.</p>
    <p><a href="/property-object-review.html?dataset=${datasetId}">Buka object review tool</a></p>
  </header>
  <main class="grid">
${cards}
  </main>
</body>
</html>`;
}

async function main() {
  const dataset = JSON.parse(await readFile(DATASET_PATH, "utf8"));
  const rootPhotos = (dataset.items || []).filter((item) => !item.sourceRelativePath?.includes("\\") && !item.sourceRelativePath?.includes("/"));
  const groups = new Map();
  for (const item of rootPhotos) {
    const objectName = objectNameFromSource(item.sourceName);
    if (!groups.has(objectName)) groups.set(objectName, []);
    groups.get(objectName).push(item);
  }

  const objects = [...groups.entries()]
    .map(([objectName, photos]) => buildObjectRecord(objectName, photos))
    .sort((a, b) => a.objectName.localeCompare(b.objectName));

  const payload = {
    datasetId,
    generatedAt: new Date().toISOString(),
    count: objects.length,
    photoCount: rootPhotos.length,
    note: "Real-case PDFs are intentionally excluded. This object dataset groups named sample photos from the root property folder.",
    objects
  };

  await mkdir(DATASET_DIR, { recursive: true });
  await writeFile(OBJECTS_PATH, JSON.stringify(payload, null, 2), "utf8");
  await writeFile(join(DATASET_DIR, "objects.html"), buildIndexHtml(objects), "utf8");
  console.log(JSON.stringify({
    objectsPath: OBJECTS_PATH,
    count: payload.count,
    photoCount: payload.photoCount,
    objects: objects.map((item) => ({ objectName: item.objectName, photoCount: item.photoCount, expectedOccupancy: item.expectedOccupancy }))
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
