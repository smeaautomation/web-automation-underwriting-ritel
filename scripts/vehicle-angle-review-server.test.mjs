import assert from "node:assert/strict";
import test from "node:test";
import { join, resolve } from "node:path";
import {
  applyReviewLabel,
  applyVehiclePhotoGuardResult,
  buildManifestRecord,
  buildReviewHtml,
  buildUploadedImageRecord,
  detectDocumentLikeFileName,
  detectVehicleDetailLikeFileName,
  extractIndonesianPlateNumber,
  isVehicleImageFile,
  mergePredictionRecords,
  normalizeFortCyberAngleClassForSlot,
  normalizeIndonesianPlateText,
  normalizeReviewLabel,
  normalizeUploadFileName,
  recordsToCsv,
  shouldRunPlateOcrForRecord
} from "./vehicle-angle-review-server.mjs";

test("isVehicleImageFile accepts common raster vehicle photo extensions only", () => {
  assert.equal(isVehicleImageFile("front.JPG"), true);
  assert.equal(isVehicleImageFile("rear.jpeg"), true);
  assert.equal(isVehicleImageFile("side.png"), true);
  assert.equal(isVehicleImageFile("scan.webp"), true);
  assert.equal(isVehicleImageFile("notes.pdf"), false);
  assert.equal(isVehicleImageFile("thumb.txt"), false);
});

test("buildManifestRecord derives stable review fields from an image path", () => {
  const dataRoot = resolve("D:/dataset");
  const filePath = join(dataRoot, "Toyota Avanza", "front.jpg");
  assert.deepEqual(buildManifestRecord(filePath, dataRoot, { width: 1200, height: 800 }), {
    file_path: filePath,
    file_name: "front.jpg",
    vehicle_group: "Toyota Avanza",
    image_width: 1200,
    image_height: 800,
    proposed_label: "",
    label_status: "needs_review"
  });
});

test("normalizeUploadFileName keeps only a safe raster image name", () => {
  assert.equal(normalizeUploadFileName("..\\Foto Mobil Kanan.JPG"), "Foto Mobil Kanan.JPG");
  assert.equal(normalizeUploadFileName("scan<>rear?.jpeg"), "scan__rear_.jpeg");
  assert.equal(normalizeUploadFileName("notes.pdf"), "");
});

test("buildUploadedImageRecord marks uploaded files as reviewable vehicle photos", () => {
  const filePath = resolve("D:/dataset/uploads/photo.jpg");
  assert.deepEqual(buildUploadedImageRecord(filePath, { width: 640, height: 480 }), {
    file_path: filePath,
    file_name: "photo.jpg",
    vehicle_group: "Uploaded",
    image_width: 640,
    image_height: 480,
    proposed_label: "",
    label_status: "needs_review"
  });
});

test("detectDocumentLikeFileName catches identity document uploads before angle prediction", () => {
  assert.equal(detectDocumentLikeFileName("KTP (3).jpeg"), true);
  assert.equal(detectDocumentLikeFileName("scan-stnk-belakang.jpg"), true);
  assert.equal(detectDocumentLikeFileName("Data Kendaraan.jpeg"), true);
  assert.equal(detectDocumentLikeFileName("Faktur Kendaraan.jpg"), true);
  assert.equal(detectDocumentLikeFileName("Harga Otr Kendaraan 2025 Via Web.png"), true);
  assert.equal(detectDocumentLikeFileName("Srt Bukti Penyerahan Mobil.jpg"), true);
  assert.equal(detectDocumentLikeFileName("Perubahan Tsi Disesuaikan Dengan Jenis Mobil Baru.jpg"), true);
  assert.equal(detectDocumentLikeFileName("Persetujuan Sipin.jpg"), true);
  assert.equal(detectDocumentLikeFileName("Harga Pasaran.jpeg"), true);
  assert.equal(detectDocumentLikeFileName("Foto Kendaraan 1.jpeg"), false);
  assert.equal(detectDocumentLikeFileName("Foto Mobil Belakang.jpg"), false);
});

test("detectVehicleDetailLikeFileName catches vehicle detail photos that are not angle slots", () => {
  assert.equal(detectVehicleDetailLikeFileName("Foto Kabin.jpg"), true);
  assert.equal(detectVehicleDetailLikeFileName("Dashboard.jpg"), true);
  assert.equal(detectVehicleDetailLikeFileName("Foto Speedometer.jpg"), true);
  assert.equal(detectVehicleDetailLikeFileName("Foto Speedo meter.jpeg"), true);
  assert.equal(detectVehicleDetailLikeFileName("Foto No Rangka.jpg"), true);
  assert.equal(detectVehicleDetailLikeFileName("Foto Blok Mesin.jpg"), true);
  assert.equal(detectVehicleDetailLikeFileName("Foto Kap Mesin.jpg"), true);
  assert.equal(detectVehicleDetailLikeFileName("Foto Head Unit.jpeg"), true);
  assert.equal(detectVehicleDetailLikeFileName("Foto Tampak Depan.jpg"), false);
  assert.equal(detectVehicleDetailLikeFileName("Foto Kendaraan 1.jpeg"), false);
});

test("applyVehiclePhotoGuardResult marks document uploads invalid and skips plate OCR", () => {
  const record = buildUploadedImageRecord(resolve("D:/dataset/uploads/KTP (3).jpeg"), { width: 1000, height: 700 });
  const guarded = applyVehiclePhotoGuardResult(record, {
    accepted: false,
    detected_type: "document",
    confidence: 0.95,
    evidence: "nama file menunjukkan dokumen identitas"
  });

  assert.equal(guarded.proposed_label, "invalid");
  assert.equal(guarded.fort_cyber_slot_angle_class, "document");
  assert.equal(guarded.vehicle_photo_status, "rejected");
  assert.equal(guarded.vehicle_photo_type, "document");
  assert.equal(guarded.plate_ocr_status, "skipped");
  assert.equal(guarded.plate_number, "");
  assert.match(guarded.plate_ocr_error, /bukan foto kendaraan/);
});

test("buildReviewHtml renders single-upload POC without review queue controls", () => {
  const html = buildReviewHtml();
  assert.match(html, /type="file"/);
  assert.match(html, /uploadPhoto\(\)/);
  assert.match(html, /Kategori angle/);
  assert.match(html, /Detail angle/);
  assert.match(html, /Nomor polisi/);
  assert.match(html, /pollPlateOcr/);
  assert.match(html, /categoryAngle/);
  assert.match(html, /detailAngle/);
  assert.doesNotMatch(html, /Photo Queue/);
  assert.doesNotMatch(html, /Run Fort Cyber/);
  assert.doesNotMatch(html, /Use Proposed Label/);
  assert.doesNotMatch(html, /Group|Path/);
});

test("shouldRunPlateOcrForRecord only allows front and rear categories", () => {
  assert.equal(shouldRunPlateOcrForRecord({ proposed_label: "front" }), true);
  assert.equal(shouldRunPlateOcrForRecord({ proposed_label: "rear" }), true);
  assert.equal(shouldRunPlateOcrForRecord({ proposed_label: "side" }), false);
  assert.equal(shouldRunPlateOcrForRecord({ proposed_label: "invalid" }), false);
});

test("normalizeIndonesianPlateText separates region, digits, and suffix", () => {
  assert.equal(normalizeIndonesianPlateText("b 1907 dzy"), "B 1907 DZY");
  assert.equal(normalizeIndonesianPlateText("B-I9O7-D2Y"), "B 1907 DZY");
  assert.equal(normalizeIndonesianPlateText("DK 8O5S AB"), "DK 8055 AB");
  assert.equal(normalizeIndonesianPlateText("B 2066 SOP"), "B 2066 SOP");
  assert.equal(normalizeIndonesianPlateText("8 1008 PDK"), "B 1008 PDK");
  assert.equal(normalizeIndonesianPlateText("2403 SRK"), "");
  assert.equal(normalizeIndonesianPlateText("B BRIO"), "");
  assert.equal(normalizeIndonesianPlateText("2025-09-16"), "");
});

test("extractIndonesianPlateNumber chooses the strongest OCR-like candidate", () => {
  const result = extractIndonesianPlateNumber([
    { text: "Toyota" },
    { text: "B 1907 DZY", confidence: 0.82 },
    { text: "16 SEP 2025", confidence: 0.99 }
  ]);
  assert.equal(result.normalized, "B 1907 DZY");
  assert.equal(result.status, "found");
  assert.equal(result.source_text, "B 1907 DZY");

  const noisy = extractIndonesianPlateNumber([{ text: "AB-I234-0Z", confidence: 0.71 }]);
  assert.equal(noisy.normalized, "AB 1234 OZ");

  const split = extractIndonesianPlateNumber([{ text: "A", confidence: 0.25 }, { text: "1931 RKA", confidence: 0.99 }]);
  assert.equal(split.normalized, "A 1931 RKA");

  const splitWithNoise = extractIndonesianPlateNumber([{ text: "A" }, { text: "mm" }, { text: "11" }, { text: "1931 RKA" }]);
  assert.equal(splitWithNoise.normalized, "A 1931 RKA");

  const splitSuffix = extractIndonesianPlateNumber([{ text: "B 2066", confidence: 0.91 }, { text: "SOP", confidence: 0.9 }]);
  assert.equal(splitSuffix.status, "found");
  assert.equal(splitSuffix.normalized, "B 2066 SOP");

  const missingPrefix = extractIndonesianPlateNumber([{ text: "1520 DFC", confidence: 0.99 }]);
  assert.equal(missingPrefix.status, "needs_review");
  assert.equal(missingPrefix.normalized, "1520 DFC");

  const noisyPrefixNearPlate = extractIndonesianPlateNumber([
    { text: "H", confidence: 0.47, box: [[710, 1217], [847, 1217], [847, 1360], [710, 1360]] },
    { text: "A", confidence: 0.58, box: [[444, 1245], [515, 1256], [505, 1323], [434, 1312]] },
    { text: "T", confidence: 0.39, box: [[1632, 1285], [1766, 1274], [1770, 1317], [1636, 1327]] },
    { text: "1520 DFC", confidence: 0.99, box: [[712, 1380], [1173, 1418], [1154, 1647], [693, 1609]] }
  ]);
  assert.equal(noisyPrefixNearPlate.status, "needs_review");
  assert.equal(noisyPrefixNearPlate.normalized, "1520 DFC");

  const weak = extractIndonesianPlateNumber([{ text: "D5B", confidence: 0.28 }]);
  assert.equal(weak.status, "needs_review");
  assert.equal(weak.normalized, "D 58");

  const overlay = extractIndonesianPlateNumber([{ text: "S 154° SE", confidence: 0.96 }]);
  assert.equal(overlay.status, "not_found");

  const none = extractIndonesianPlateNumber([{ text: "AVANZA" }, { text: "SEPTEMBER 2025" }]);
  assert.equal(none.status, "not_found");
  assert.equal(none.normalized, "");
});

test("mergePredictionRecords overlays Fort Cyber prediction by file_path", () => {
  const base = [{
    file_path: resolve("D:/dataset/front.jpg"),
    file_name: "front.jpg",
    proposed_label: "",
    label_status: "needs_review"
  }];

  const merged = mergePredictionRecords(base, [{
    file_path: resolve("D:/dataset/front.jpg"),
    angle_degrees: 12.34,
    proposed_label: "front",
    model_angle_class: "front_right",
    elapsed_ms: 1534
  }]);

  assert.equal(merged[0].proposed_label, "front");
  assert.equal(merged[0].fort_cyber_angle_degrees, 12.34);
  assert.equal(merged[0].fort_cyber_angle_class, "front_right");
  assert.equal(merged[0].fort_cyber_slot_angle_class, "front_left");
  assert.equal(merged[0].fort_cyber_elapsed_ms, 1534);
});

test("normalizeFortCyberAngleClassForSlot flips Fort Cyber left/right direction for review angle", () => {
  assert.equal(normalizeFortCyberAngleClassForSlot("front_left"), "front_right");
  assert.equal(normalizeFortCyberAngleClassForSlot("front_right"), "front_left");
  assert.equal(normalizeFortCyberAngleClassForSlot("back_left"), "back_right");
  assert.equal(normalizeFortCyberAngleClassForSlot("back_right"), "back_left");
  assert.equal(normalizeFortCyberAngleClassForSlot("left"), "right");
  assert.equal(normalizeFortCyberAngleClassForSlot("right"), "left");
  assert.equal(normalizeFortCyberAngleClassForSlot("front"), "front");
  assert.equal(normalizeFortCyberAngleClassForSlot("back"), "back");
  assert.equal(normalizeFortCyberAngleClassForSlot(""), "");
});

test("normalizeFortCyberAngleClassForSlot keeps detail consistent with main category", () => {
  assert.equal(normalizeFortCyberAngleClassForSlot("back", "front"), "front");
  assert.equal(normalizeFortCyberAngleClassForSlot("back_left", "front"), "front");
  assert.equal(normalizeFortCyberAngleClassForSlot("front", "rear"), "back");
  assert.equal(normalizeFortCyberAngleClassForSlot("front_right", "rear"), "back");
  assert.equal(normalizeFortCyberAngleClassForSlot("front_left", "side"), "side");
  assert.equal(normalizeFortCyberAngleClassForSlot("right", "side"), "left");
});

test("applyReviewLabel confirms an allowed label without erasing proposed label", () => {
  const records = [{
    file_path: resolve("D:/dataset/front.jpg"),
    file_name: "front.jpg",
    proposed_label: "front",
    label_status: "needs_review"
  }];

  const updated = applyReviewLabel(records, 0, "rear");
  assert.equal(updated[0].review_label, "rear");
  assert.equal(updated[0].proposed_label, "front");
  assert.equal(updated[0].label_status, "confirmed");
  assert.match(updated[0].reviewed_at, /^\d{4}-\d{2}-\d{2}T/);
});

test("normalizeReviewLabel keeps only UI labels", () => {
  assert.equal(normalizeReviewLabel(" FRONT "), "front");
  assert.equal(normalizeReviewLabel("rear"), "rear");
  assert.equal(normalizeReviewLabel("side"), "side");
  assert.equal(normalizeReviewLabel("invalid"), "invalid");
  assert.equal(normalizeReviewLabel("left_side"), "");
});

test("recordsToCsv emits review columns with quoted paths", () => {
  const csv = recordsToCsv([{
    file_path: "D:/dataset/Toyota, front.jpg",
    file_name: "Toyota, front.jpg",
    vehicle_group: "Toyota",
    image_width: 1200,
    image_height: 800,
    proposed_label: "front",
    review_label: "rear",
    label_status: "confirmed",
    fort_cyber_angle_degrees: 12.34,
    fort_cyber_elapsed_ms: 1534
  }]);

  assert.match(csv, /^file_path,file_name,vehicle_group,/);
  assert.match(csv, /"D:\/dataset\/Toyota, front.jpg"/);
  assert.match(csv, /rear,confirmed,12.34/);
  assert.match(csv, /1534/);
});
