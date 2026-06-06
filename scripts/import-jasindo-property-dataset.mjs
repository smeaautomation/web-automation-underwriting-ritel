import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { basename, extname, join, relative } from "node:path";

const SOURCE_DIR = "D:\\OD SMEA\\OneDrive - Asuransi Jasa Indonesia\\AA Tasks\\2025-09-15 - Dokumen Penunjang Data Latih AI\\2025-09-16 - PROPERTI";
const OUTPUT_DIR = join("output", "vision-eval-images", "jasindo-properti-2025");
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function inferOccupancy(fileName) {
  const text = fileName.toLowerCase();
  if (text.includes("rumah tinggal")) return "Rumah tinggal";
  if (text.includes("rumah kost") || text.includes("rumah kos")) return "Rumah kos";
  if (text.includes("ruko")) return "Toko";
  if (text.includes("bengkel")) return "Toko";
  if (text.includes("spbu")) return "Toko";
  if (text.includes("rumah makan")) return "Toko";
  if (text.includes("kantor")) return "Kantor";
  if (text.includes("sekolah")) return "Kantor";
  if (text.includes("masjid") || text.includes("gereja")) return "Kantor";
  return "unknown";
}

function inferExpectedResult(fileName) {
  const text = fileName.toLowerCase();
  if (text.includes("rumah tinggal")) return "match";
  if (text.includes("rumah kost") || text.includes("rumah kos")) return "partial";
  if (text.includes("ruko") || text.includes("bengkel") || text.includes("spbu") || text.includes("rumah makan")) return "mismatch";
  return "manual_review";
}

function inferBucket(fileName) {
  const text = fileName.toLowerCase();
  if (text.includes("rumah tinggal")) return "rumah_tinggal";
  if (text.includes("rumah kost") || text.includes("rumah kos")) return "rumah_kos";
  if (text.includes("ruko")) return "ruko";
  if (text.includes("bengkel")) return "bengkel";
  if (text.includes("spbu")) return "spbu";
  if (text.includes("rumah makan")) return "rumah_makan";
  if (text.includes("kantor")) return "kantor";
  if (text.includes("masjid")) return "masjid";
  if (text.includes("gereja")) return "gereja";
  if (text.includes("sekolah")) return "sekolah";
  return "lainnya";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function listImages(root) {
  const { readdir, stat } = await import("node:fs/promises");
  const entries = await readdir(root, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listImages(fullPath));
    } else if (entry.isFile() && IMAGE_EXTENSIONS.has(extname(entry.name).toLowerCase())) {
      const fileStat = await stat(fullPath);
      files.push({ fullPath, size: fileStat.size, mtime: fileStat.mtime.toISOString() });
    }
  }
  return files;
}

function buildIndexHtml(items) {
  const cards = items.map((item) => `
      <article class="card">
        <img src="./${escapeHtml(item.localFile)}" alt="${escapeHtml(item.id)}">
        <div class="body">
          <div class="topline">
            <strong>${escapeHtml(item.id)}</strong>
            <span>${escapeHtml(item.bucket)}</span>
          </div>
          <table>
            <tr><th>File</th><td>${escapeHtml(item.sourceName)}</td></tr>
            <tr><th>Input awal</th><td>${escapeHtml(item.declaredOccupancy)} / ${escapeHtml(item.declaredConstructionClass)}</td></tr>
            <tr><th>Expected awal</th><td>${escapeHtml(item.expectedOccupancyResult)} / ${escapeHtml(item.expectedRecommendation)}</td></tr>
          </table>
        </div>
      </article>`).join("\n");

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Jasindo Properti 2025 Dataset</title>
  <style>
    :root { font-family: Inter, Arial, sans-serif; color: #102033; background: #f4f7fb; }
    body { margin: 0; padding: 28px; }
    header { max-width: 1220px; margin: 0 auto 18px; }
    h1 { margin: 0 0 8px; font-size: 26px; }
    p { margin: 0 0 6px; color: #53657c; }
    .grid { max-width: 1220px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 14px; }
    .card { overflow: hidden; border: 1px solid #d9e2ef; border-radius: 8px; background: #fff; }
    img { display: block; width: 100%; height: 230px; object-fit: cover; background: #e9eef5; }
    .body { padding: 14px; }
    .topline { display: flex; justify-content: space-between; gap: 10px; align-items: center; margin-bottom: 10px; }
    .topline span { border-radius: 999px; padding: 4px 8px; font-size: 12px; font-weight: 800; background: #e2e8f0; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { border-top: 1px solid #edf1f7; padding: 7px 0; text-align: left; vertical-align: top; }
    th { width: 92px; color: #53657c; font-weight: 700; }
  </style>
</head>
<body>
  <header>
    <h1>Jasindo Properti 2025 Dataset</h1>
    <p>Dataset foto dari folder dokumen penunjang data latih AI property.</p>
    <p><a href="/property-labeling-tool.html?dataset=jasindo-properti-2025">Buka labeling tool untuk dataset ini</a></p>
  </header>
  <main class="grid">
${cards}
  </main>
</body>
</html>`;
}

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true });
  const files = await listImages(SOURCE_DIR);
  const items = [];
  let index = 0;
  for (const file of files) {
    index += 1;
    const sourceName = basename(file.fullPath);
    const extension = extname(sourceName).toLowerCase() || ".jpg";
    const bucket = inferBucket(sourceName);
    const id = `${String(index).padStart(3, "0")}_${bucket}_${slugify(sourceName)}`;
    const localFile = `${id}${extension}`;
    await copyFile(file.fullPath, join(OUTPUT_DIR, localFile));
    items.push({
      id,
      bucket,
      sourceName,
      sourcePath: file.fullPath,
      sourceRelativePath: relative(SOURCE_DIR, file.fullPath),
      localFile,
      relativePath: `vision-eval-images/jasindo-properti-2025/${localFile}`,
      bytes: file.size,
      sourceModifiedAt: file.mtime,
      declaredOccupancy: inferOccupancy(sourceName),
      declaredConstructionClass: "Kelas 1",
      expectedOccupancyResult: inferExpectedResult(sourceName),
      expectedConstructionClass: "unknown",
      expectedRecommendation: inferExpectedResult(sourceName) === "match" ? "pass" : "manual_review"
    });
  }

  const metadata = {
    datasetId: "jasindo-properti-2025",
    generatedAt: new Date().toISOString(),
    sourceDir: SOURCE_DIR,
    count: items.length,
    groups: items.reduce((acc, item) => {
      acc[item.bucket] = (acc[item.bucket] || 0) + 1;
      return acc;
    }, {}),
    note: "Initial labels are inferred from filenames and must be reviewed in the labeling tool.",
    items
  };
  await writeFile(join(OUTPUT_DIR, "dataset.json"), JSON.stringify(metadata, null, 2), "utf8");
  await writeFile(join(OUTPUT_DIR, "index.html"), buildIndexHtml(items), "utf8");
  console.log(JSON.stringify({ outputDir: OUTPUT_DIR, count: items.length, groups: metadata.groups }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
