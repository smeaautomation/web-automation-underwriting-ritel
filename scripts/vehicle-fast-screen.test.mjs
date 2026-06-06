import test, { after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { applyFastVehiclePhotoSetValidation, applyFastVehicleScreenRules, applySidePairValidation, closeFastVehicleScreenWorkers, runFastVehicleScreen } from "./vehicle-fast-screen.mjs";

const KBM_ROOT = "D:\\OD SMEA\\OneDrive - Asuransi Jasa Indonesia\\AA Tasks\\2025-09-15 - Dokumen Penunjang Data Latih AI\\2025-09-16 - KBM";
const KBM_OCR_ROOT = "D:\\OD SMEA\\OneDrive - Asuransi Jasa Indonesia\\Automation\\OCR Engine\\2025-09-15 - Dokumen Penunjang Data Latih AI\\2025-09-16 - KBM";
const PRODUCTION_ROOT = "D:\\OD SMEA\\OneDrive - Asuransi Jasa Indonesia\\Tertanggung";
const FAST_URL = "http://127.0.0.1:18890/screen-vehicle-photo-fast";
const FAST_OCR_URL = "http://127.0.0.1:18890/screen-vehicle-photo-fast-ocr";
const FAST_SET_URL = "http://127.0.0.1:18890/screen-vehicle-photo-set-fast";
const FAST_SET_OCR_URL = "http://127.0.0.1:18890/screen-vehicle-photo-set-fast-ocr";
const HEALTH_URL = "http://127.0.0.1:18890/health";

after(() => {
  closeFastVehicleScreenWorkers();
});

async function skipIfFastServiceUnavailable(t) {
  try {
    const response = await fetch(HEALTH_URL, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) t.skip("fast vehicle service tidak berjalan");
  } catch {
    t.skip("fast vehicle service tidak berjalan");
  }
}

function imageDataUrl(path) {
  return `data:image/jpeg;base64,${readFileSync(path).toString("base64")}`;
}

test("fast screen menerima foto depan bila angle dan plat cocok tanpa damage assessment", () => {
  const result = applyFastVehicleScreenRules({
    view_detection: { detected_view: "front", confidence: 0.86 },
    plate_ocr: {
      text: "DD 1241 NUL",
      normalized: "DD1241NUL",
      status: "read",
      confidence: 0.94,
      candidates: ["DD1241NUL"]
    }
  }, {
    slot: "frontView",
    plateNumber: "DD1241NUL"
  });

  assert.equal(result.decision.result, "accept");
  assert.equal(result.view_validation.status, "pass");
  assert.equal(result.plate_validation.status, "pass");
  assert.equal(result.damage_assessment, undefined);
  assert.equal(result.decision_table.some((row) => row.object === "Damage"), false);
});

test("fast screen menolak slot wajib plat jika nomor polisi input kosong", () => {
  const result = applyFastVehicleScreenRules({
    view_detection: { detected_view: "front", confidence: 0.86 },
    plate_ocr: {
      text: "B 1234 XYZ",
      normalized: "B1234XYZ",
      status: "read",
      confidence: 0.94,
      candidates: ["B1234XYZ"]
    }
  }, {
    slot: "frontView",
    plateNumber: ""
  });

  assert.equal(result.plate_validation.status, "fail");
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /nomor polisi input wajib diisi/);
});

test("fast screen memperlakukan alias front_view sebagai slot wajib plat", () => {
  const result = applyFastVehicleScreenRules({
    view_detection: { detected_view: "front", confidence: 0.86 },
    plate_ocr: {
      text: "B 1234 XYZ",
      normalized: "B1234XYZ",
      status: "read",
      confidence: 0.94,
      candidates: ["B1234XYZ"]
    }
  }, {
    slot: "front_view",
    plateNumber: ""
  });

  assert.equal(result.evidence.required_view, "front");
  assert.equal(result.plate_validation.status, "fail");
  assert.equal(result.decision.result, "retake_photo");
});

test("fast screen menerima suffix plat dengan karakter OCR mirip", () => {
  const result = applyFastVehicleScreenRules({
    view_detection: { detected_view: "front", confidence: 0.82 },
    plate_ocr: {
      text: "B 1035 D0T",
      normalized: "B1035D0T",
      status: "read",
      confidence: 0.91,
      candidates: ["B1035D0T"]
    }
  }, {
    slot: "frontView",
    plateNumber: "B1035DOT"
  });

  assert.equal(result.decision.result, "accept");
  assert.equal(result.plate_validation.status, "pass");
});

test("fast screen menerima suffix Z yang terbaca 2 oleh OCR", () => {
  const result = applyFastVehicleScreenRules({
    view_detection: { detected_view: "front_angle", confidence: 0.82 },
    plate_ocr: {
      text: "2595 SR2",
      normalized: "2595SR2",
      status: "read",
      confidence: 0.96,
      candidates: ["2595SR2"]
    }
  }, {
    slot: "frontAngle",
    plateNumber: "B2595SRZ"
  });

  assert.equal(result.decision.result, "accept");
  assert.equal(result.plate_validation.status, "pass");
});

test("fast screen menerima OCR suffix beda satu karakter bila angka plat persis", () => {
  const result = applyFastVehicleScreenRules({
    view_detection: { detected_view: "front_angle", confidence: 0.82 },
    plate_ocr: {
      text: "1586 SUS",
      normalized: "1586SUS",
      status: "read",
      confidence: 0.92,
      candidates: ["1586SUS"]
    }
  }, {
    slot: "frontAngle",
    plateNumber: "B1586SAS"
  });

  assert.equal(result.decision.result, "accept");
  assert.equal(result.plate_validation.status, "pass");
});

test("fast screen menerima plat bila OCR hanya kehilangan prefix wilayah", () => {
  const result = applyFastVehicleScreenRules({
    view_detection: { detected_view: "front", confidence: 0.82 },
    plate_ocr: {
      text: "2595 SRZ",
      normalized: "2595SRZ",
      status: "read",
      confidence: 0.94,
      candidates: ["2595SRZ"]
    }
  }, {
    slot: "frontView",
    plateNumber: "B2595SRZ"
  });

  assert.equal(result.decision.result, "accept");
  assert.equal(result.plate_validation.status, "pass");
});

test("fast screen retake hanya karena angle salah atau plat gagal", () => {
  const result = applyFastVehicleScreenRules({
    view_detection: { detected_view: "rear", confidence: 0.84 },
    plate_ocr: {
      text: "DD 1241 NUL",
      normalized: "DD1241NUL",
      status: "read",
      confidence: 0.94,
      candidates: ["DD1241NUL"]
    }
  }, {
    slot: "frontView",
    plateNumber: "DD1241NUL"
  });

  assert.equal(result.decision.result, "retake_photo");
  assert.equal(result.decision.blocking, true);
  assert.match(result.decision.reason, /slot meminta front/);
});

test("fast screen tidak menjalankan OCR untuk slot samping", () => {
  const result = applyFastVehicleScreenRules({
    view_detection: { detected_view: "left_side", confidence: 0.78 },
    plate_ocr: { status: "unknown", normalized: "", candidates: [] }
  }, {
    slot: "sideFull",
    plateNumber: "B1234XYZ"
  });

  assert.equal(result.decision.result, "accept");
  assert.equal(result.plate_validation.status, "not_required");
  assert.equal(result.view_validation.status, "pass");
});

test("fast screen menolak foto depan yang dikirim sebagai slot kanan", () => {
  const result = applyFastVehicleScreenRules({
    view_detection: {
      detected_view: "front",
      confidence: 0.82,
      evidence: "plat nomor terbaca pada foto frontal"
    },
    plate_ocr: {
      text: "B 1035 D0T",
      normalized: "B1035D0T",
      status: "read",
      confidence: 0.91,
      candidates: ["B1035D0T"]
    }
  }, {
    slot: "rightView",
    plateNumber: "B1035DOT"
  });

  assert.equal(result.view_validation.status, "fail");
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /slot meminta right_side/);
});

test("fast screen menolak foto depan yang dikirim sebagai slot belakang atau interior", () => {
  for (const slot of ["backView", "dashboardView", "vinView", "speedometer"]) {
    const result = applyFastVehicleScreenRules({
      view_detection: {
        detected_view: "front",
        confidence: 0.82,
        evidence: "plat nomor depan terbaca jelas"
      },
      plate_ocr: {
        text: "B 1035 D0T",
        normalized: "B1035D0T",
        status: "read",
        confidence: 0.91,
        candidates: ["B1035D0T"]
      }
    }, {
      slot,
      plateNumber: "B1035DOT"
    });

    assert.equal(result.view_validation.status, "fail", slot);
    assert.equal(result.decision.result, "retake_photo", slot);
  }
});

test("fast screen menolak foto yang bukan kendaraan", () => {
  const result = applyFastVehicleScreenRules({
    vehicle_visible: false,
    view_detection: {
      detected_view: "unknown",
      confidence: 0.2,
      evidence: "tidak ada objek kendaraan yang jelas"
    }
  }, {
    slot: "frontView",
    plateNumber: "B1234XYZ"
  });

  assert.equal(result.photo_validity.status, "fail");
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /bukan foto kendaraan/);
});

test("fast screen menolak dokumen yang diupload sebagai foto kendaraan", () => {
  const result = applyFastVehicleScreenRules({
    vehicle_visible: true,
    view_detection: {
      detected_view: "document",
      confidence: 0.91,
      evidence: "area dokumen memenuhi frame"
    }
  }, {
    slot: "frontView",
    plateNumber: "B1234XYZ"
  });

  assert.equal(result.evidence.vehicle_visible, false);
  assert.equal(result.photo_validity.status, "fail");
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /dokumen, bukan foto kendaraan/);
});

test("fast screen menolak foto layar atau indikasi fraud sederhana", () => {
  for (const screening of [
    { screenshot_suspected: true },
    { screen_photo_suspected: true },
    { fraud_suspected: true },
    { fraud_signals: ["screen_rephotograph"] }
  ]) {
    const result = applyFastVehicleScreenRules({
      view_detection: { detected_view: "front", confidence: 0.82 },
      plate_ocr: { text: "B 1234 XYZ", normalized: "B1234XYZ", status: "read", confidence: 0.9, candidates: ["B1234XYZ"] },
      ...screening
    }, {
      slot: "frontView",
      plateNumber: "B1234XYZ"
    });

    assert.equal(result.photo_validity.status, "fail");
    assert.equal(result.decision.result, "retake_photo");
    assert.match(result.decision.reason, /indikasi foto layar|indikasi fraud/);
  }
});

test("real sample side detector membaca Camry sisi kanan dari satu foto", async (t) => {
  const imagePath = join(KBM_ROOT, "Camry (2).jpg");
  if (!existsSync(imagePath)) t.skip("sample KBM tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "right_side",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "right_side");
  assert.ok(screening.view_detection.confidence >= 0.55);
  assert.ok(screening.elapsedMs < 5000, `expected Camry side fast path below 5000ms, got ${screening.elapsedMs}ms`);
});

test("real sample side detector membaca Rush 2 sisi kiri dari satu foto", async (t) => {
  const imagePath = join(KBM_ROOT, "Rush 2 (2).jpeg");
  if (!existsSync(imagePath)) t.skip("sample KBM tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "left_side",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "left_side");
  assert.ok(screening.view_detection.confidence >= 0.55);
  assert.ok(screening.elapsedMs < 5000, `expected Rush side fast path below 5000ms, got ${screening.elapsedMs}ms`);
});

test("real KBM foto sisi tidak boleh diterima untuk kiri dan kanan sekaligus", async (t) => {
  const imagePath = join(KBM_OCR_ROOT, "Avanza (2).jpg");
  if (!existsSync(imagePath)) t.skip("sample KBM OCR Avanza tidak tersedia di mesin ini");

  const leftScreening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "left_side",
    timeoutMs: 45000
  });
  const rightScreening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "right_side",
    timeoutMs: 45000
  });
  const leftResult = applyFastVehicleScreenRules(leftScreening, {
    slot: "leftView",
    plateValidationDisabled: true
  });
  const rightResult = applyFastVehicleScreenRules(rightScreening, {
    slot: "rightView",
    plateValidationDisabled: true
  });

  assert.notEqual(leftResult.decision.result, "accept");
  assert.equal(rightResult.decision.result, "accept");
  assert.equal(leftResult.evidence.detected_view, rightResult.evidence.detected_view);
});

test("real KBM Innova Reborn front mengarah kiri harus leftView bukan rightView", async (t) => {
  const imagePath = join(KBM_OCR_ROOT, "Innova Reborn (6).jpeg");
  if (!existsSync(imagePath)) t.skip("sample KBM OCR Innova Reborn tidak tersedia di mesin ini");

  const leftScreening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "left_side",
    timeoutMs: 45000
  });
  const rightScreening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "right_side",
    timeoutMs: 45000
  });
  const leftResult = applyFastVehicleScreenRules(leftScreening, {
    slot: "leftView",
    plateValidationDisabled: true
  });
  const rightResult = applyFastVehicleScreenRules(rightScreening, {
    slot: "rightView",
    plateValidationDisabled: true
  });

  assert.equal(leftScreening.view_detection.detected_view, "left_side");
  assert.equal(leftResult.decision.result, "accept");
  assert.equal(rightScreening.view_detection.detected_view, "left_side");
  assert.equal(rightResult.decision.result, "retake_photo");
});

test("real KBM Rush front tidak boleh diterima sebagai rightView", async (t) => {
  const imagePath = join(KBM_OCR_ROOT, "Rush (7).jpeg");
  if (!existsSync(imagePath)) t.skip("sample KBM OCR Rush tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "right_side",
    timeoutMs: 45000
  });
  const result = applyFastVehicleScreenRules(screening, {
    slot: "rightView",
    plateValidationDisabled: true
  });

  assert.equal(screening.view_detection.detected_view, "front");
  assert.equal(result.decision.result, "retake_photo");
});

test("real sample Outlander front-angle tidak diterima sebagai side penuh", async (t) => {
  const imagePath = join(KBM_ROOT, "Outlander (2).jpeg");
  if (!existsSync(imagePath)) t.skip("sample KBM tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "left_side",
    timeoutMs: 45000
  });

  assert.notEqual(screening.view_detection.detected_view, "left_side");
  assert.ok(screening.elapsedMs < 1000, `expected Outlander side fast path below 1000ms, got ${screening.elapsedMs}ms`);
});

test("real production STNK tidak boleh lolos sebagai foto kendaraan", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Dra Dwi Infisitawati", "2024-11-13 - NO-POLIS", "1_Input", "STNK.jpg");
  if (!existsSync(imagePath)) t.skip("sample STNK production tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: true,
    expectedView: "front",
    timeoutMs: 45000
  });
  const result = applyFastVehicleScreenRules(screening, {
    slot: "frontView",
    plateNumber: ""
  });

  assert.equal(screening.view_detection.detected_view, "document");
  assert.ok(screening.elapsedMs < 5000, `expected STNK document rejection below 5000ms, got ${screening.elapsedMs}ms`);
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /dokumen, bukan foto kendaraan/);
});

test("real production foto kiri tidak boleh diklasifikasi sebagai dokumen", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Kiri.jpeg");
  if (!existsSync(imagePath)) t.skip("sample production kiri tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "left_side",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "left_side");
});

test("real production Kamal kiri side-full tidak kebalik menjadi kanan", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Kamal Misran Dullah", "2024-11-13 - 703.601.110.24.00705000000", "2_Proses", "Data Pengajuan", "Foto Tampak Kiri.jpg");
  if (!existsSync(imagePath)) t.skip("sample production Kamal kiri tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "left_side",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "left_side");
  assert.ok(screening.elapsedMs < 5000, `expected Kamal side fast path below 5000ms, got ${screening.elapsedMs}ms`);
});

test("real production Meiga kanan side-full tidak kebalik menjadi kiri", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Meiga Pranuraini", "2026-02-17 - NO-POLIS", "1_Input", "Foto Tampak Kanan.jpg");
  if (!existsSync(imagePath)) t.skip("sample production Meiga kanan tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "right_side",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "right_side");
  assert.ok(screening.elapsedMs < 5000, `expected Meiga side fast path below 5000ms, got ${screening.elapsedMs}ms`);
});

test("real production foto belakang tidak boleh diklasifikasi sebagai dokumen", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Belakang.jpeg");
  if (!existsSync(imagePath)) t.skip("sample production belakang tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: true,
    expectedView: "rear",
    expectedPlate: "B1931RKA",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "rear");
  assert.equal(screening.plate_ocr.status, "read");
  assert.ok(screening.plate_ocr.normalized.endsWith("1931RKA"));
});

test("real production front angle tidak boleh diklasifikasi sebagai dokumen", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Online Chanel RO Jakarta", "Grace Widya Tjahjadi", "2024-12-05 - NO-POLIS", "1_Input", "Foto Depan Tampak Kanan.jpg");
  if (!existsSync(imagePath)) t.skip("sample production front angle tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: true,
    expectedView: "front_angle",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "front_angle");
});

test("real production Cahyo depan tidak boleh diklasifikasi sebagai dokumen", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Cahyo Adi", "2024-10-18 - 703.601.100.24.00630-000-000", "1_Input", "Dok Akseptasi", "Foto tampak Depan.jpg");
  if (!existsSync(imagePath)) t.skip("sample production Cahyo depan tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: true,
    expectedView: "front",
    expectedPlate: "B1756NJI",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "front");
  assert.equal(screening.plate_ocr.normalized, "B1756NJI");
});

test("real production Surya belakang tidak boleh diklasifikasi sebagai dokumen", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Online Chanel RO Jakarta", "PT Surya Bintang Cemerlang", "2025-01-10 - NO-POLIS", "1_Input", "Foto Tampak Belakang.jpg");
  if (!existsSync(imagePath)) t.skip("sample production Surya belakang tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: true,
    expectedView: "rear",
    expectedPlate: "B2759KZP",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "rear");
  assert.equal(screening.plate_ocr.status, "read");
  assert.ok(screening.plate_ocr.normalized.endsWith("2759KZP"));
});

test("real KBM Brio belakang membaca plat rendah di bumper", async (t) => {
  const imagePath = join(KBM_OCR_ROOT, "Brio (6).jpeg");
  if (!existsSync(imagePath)) t.skip("sample KBM OCR Brio tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: true,
    expectedView: "rear",
    expectedPlate: "DD1241NUL",
    timeoutMs: 45000
  });
  const result = applyFastVehicleScreenRules(screening, {
    slot: "backView",
    plateNumber: "DD1241NUL"
  });

  assert.equal(screening.view_detection.detected_view, "rear");
  assert.equal(screening.plate_ocr.status, "read");
  assert.equal(screening.plate_ocr.normalized, "DD1241NUL");
  assert.equal(result.decision.result, "accept");
});

test("real production Alya rear-quarter kanan diterima untuk slot kanan", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Alya Faiza QQ Eka Bhayu Setta", "2025-12-22 - 701.601.100.25.00093000000", "1_Input", "Tampak Belakang Sebelah Kanan.jpeg");
  if (!existsSync(imagePath)) t.skip("sample production Alya kanan tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "right_side",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "right_side");
  assert.ok(screening.view_detection.confidence >= 0.5);
});

test("real production Alya rear-quarter kanan tetap tidak diterima sebagai sideFull", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Alya Faiza QQ Eka Bhayu Setta", "2025-12-22 - 701.601.100.25.00093000000", "1_Input", "Tampak Belakang Sebelah Kanan.jpeg");
  if (!existsSync(imagePath)) t.skip("sample production Alya kanan tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "side",
    timeoutMs: 45000
  });

  assert.notEqual(screening.view_detection.detected_view, "right_side");
});

test("real production Alya rear-quarter kiri diterima untuk slot kiri", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Alya Faiza QQ Eka Bhayu Setta", "2025-12-22 - 701.601.100.25.00093000000", "1_Input", "Tampak Belakang Sebelah Kiri.jpeg");
  if (!existsSync(imagePath)) t.skip("sample production Alya kiri tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "left_side",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "left_side");
  assert.ok(screening.view_detection.confidence >= 0.5);
});

test("real production Grace front-angle OCR membaca plat", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Online Chanel RO Jakarta", "Grace Widya Tjahjadi", "2024-12-05 - NO-POLIS", "1_Input", "Foto Depan Tampak Kanan.jpg");
  if (!existsSync(imagePath)) t.skip("sample production Grace front-angle tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: true,
    expectedView: "front_angle",
    expectedPlate: "F1741FBG",
    timeoutMs: 45000
  });

  assert.ok(screening.plate_ocr.normalized.endsWith("1741FBG"));
});

test("real production front-angle kanan tetap terbaca angle meski plat tidak terbaca", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Muhammad Norman", "2024-12-20 - 701.601.100.24.00079000000", "1_Input", "Foto Tampak Depan Kanan.jpeg");
  if (!existsSync(imagePath)) t.skip("sample production front-angle kanan tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: true,
    expectedView: "front_angle",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "front_angle");
  assert.notEqual(screening.plate_ocr.status, "read");
});

test("real production front-angle kiri tetap terbaca angle meski plat tidak terbaca", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Muhammad Norman", "2024-12-20 - 701.601.100.24.00079000000", "1_Input", "Foto Tampak Depan Kiri.jpeg");
  if (!existsSync(imagePath)) t.skip("sample production front-angle kiri tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: true,
    expectedView: "front_angle",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "front_angle");
  assert.notEqual(screening.plate_ocr.status, "read");
});

test("real production foto kanan rear-quarter tetap diterima sebagai side kanan", async (t) => {
  const imagePath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Kanan.jpeg");
  if (!existsSync(imagePath)) t.skip("sample production kanan tidak tersedia di mesin ini");

  const screening = await runFastVehicleScreen({
    imagePath,
    plateOcr: false,
    expectedView: "right_side",
    timeoutMs: 45000
  });

  assert.equal(screening.view_detection.detected_view, "right_side");
});

test("pair validation menerima dua sisi kendaraan yang berlawanan", () => {
  const result = applySidePairValidation(
    { slot: "leftView", detected_view: "left_side", evidence_confidence: 0.88 },
    { slot: "rightView", detected_view: "right_side", evidence_confidence: 0.6 }
  );

  assert.equal(result.status, "pass");
  assert.equal(result.result, "opposite_side");
});

test("pair validation menolak dua foto sisi dengan angle sama", () => {
  const result = applySidePairValidation(
    { slot: "leftView", detected_view: "right_side", evidence_confidence: 0.6 },
    { slot: "rightView", detected_view: "right_side", evidence_confidence: 0.6 }
  );

  assert.equal(result.status, "fail");
  assert.equal(result.result, "same_angle");
  assert.equal(result.blocking, true);
});

test("set validation menolak batch kanan kiri yang terbaca angle sisi sama", () => {
  const photos = [
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "left_side", confidence: 0.82 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "leftView",
      plateNumber: "B1042TJL"
    }),
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "left_side", confidence: 0.79 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "rightView",
      plateNumber: "B1042TJL"
    })
  ].map((result, index) => ({
    fileId: `photo_${index + 1}`,
    ...result
  }));

  const result = applyFastVehiclePhotoSetValidation(photos);

  assert.equal(result.set_validation.status, "fail");
  assert.equal(result.set_validation.blocking, true);
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /rightView dan leftView terbaca angle sisi yang sama/);
  assert.equal(result.photos[0].set_validation.status, "fail");
  assert.equal(result.photos[1].set_validation.status, "fail");
  assert.equal(result.photos[0].decision.result, "retake_photo");
  assert.equal(result.photos[1].decision.result, "retake_photo");
});

test("set validation menolak slot foto yang duplikat", () => {
  const photos = [
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "right_side", confidence: 0.88 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "rightView",
      plateNumber: "B1042TJL"
    }),
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "right_side", confidence: 0.88 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "rightView",
      plateNumber: "B1042TJL"
    })
  ].map((result, index) => ({
    fileId: `duplicate_${index + 1}`,
    ...result
  }));

  const result = applyFastVehiclePhotoSetValidation(photos);

  assert.equal(result.set_validation.status, "fail");
  assert.equal(result.set_validation.blocking, true);
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /slot foto duplikat: rightView/);
  assert.equal(result.photos[0].set_validation.status, "fail");
  assert.equal(result.photos[1].set_validation.status, "fail");
});

test("set validation tetap mengecek pair saat slot memakai alias left_side right_side", () => {
  const photos = [
    {
      fileId: "left_alias",
      slot: "left_side",
      evidence: { slot: "left_side", detected_view: "left_side", evidence_confidence: 0.88 },
      decision: { result: "accept", blocking: false, reason: "ok" },
      underwritingRules: { flags: [] }
    },
    {
      fileId: "right_alias",
      slot: "right_side",
      evidence: { slot: "right_side", detected_view: "left_side", evidence_confidence: 0.79 },
      decision: { result: "accept", blocking: false, reason: "ok" },
      underwritingRules: { flags: [] }
    }
  ];

  const result = applyFastVehiclePhotoSetValidation(photos);

  assert.equal(result.set_validation.status, "fail");
  assert.equal(result.set_validation.blocking, true);
  assert.match(result.decision.reason, /rightView dan leftView terbaca angle sisi yang sama/);
});

test("set validation menolak side pair yang tidak lengkap", () => {
  const photos = [
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "left_side", confidence: 0.88 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "leftView",
      plateNumber: "B1042TJL"
    })
  ].map((result, index) => ({
    fileId: `single_side_${index + 1}`,
    ...result
  }));

  const result = applyFastVehiclePhotoSetValidation(photos);

  assert.equal(result.set_validation.status, "fail");
  assert.equal(result.set_validation.blocking, true);
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /pasangan foto sisi belum lengkap/);
  assert.equal(result.photos[0].set_validation.status, "fail");
});

test("set validation menolak set kendaraan tanpa front dan back", () => {
  const photos = [
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "left_side", confidence: 0.88 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "leftView",
      plateNumber: "B1042TJL"
    }),
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "right_side", confidence: 0.88 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "rightView",
      plateNumber: "B1042TJL"
    })
  ].map((result, index) => ({
    fileId: `partial_set_${index + 1}`,
    ...result
  }));

  const result = applyFastVehiclePhotoSetValidation(photos);

  assert.equal(result.set_validation.status, "fail");
  assert.equal(result.set_validation.blocking, true);
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /slot wajib belum lengkap/);
  assert.match(result.decision.reason, /frontView/);
  assert.match(result.decision.reason, /backView/);
});

test("set validation memakai requiredSlots eksplisit untuk flow motor", () => {
  const photos = [
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "front_angle", confidence: 0.82 },
      plate_ocr: { status: "read", normalized: "B1234XYZ", candidates: ["B1234XYZ"], confidence: 0.9 }
    }, {
      slot: "frontAngle",
      plateNumber: "B1234XYZ"
    }),
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "side", confidence: 0.82 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "sideFull",
      plateNumber: ""
    }),
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "speedometer", confidence: 0.82 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "speedometer",
      plateNumber: ""
    })
  ].map((result, index) => ({
    fileId: `motor_${index + 1}`,
    ...result
  }));

  const result = applyFastVehiclePhotoSetValidation(photos, {
    requiredSlots: ["frontAngle", "sideFull", "speedometer"]
  });

  assert.equal(result.set_validation.status, "pass");
  assert.equal(result.decision.result, "accept");
});

test("set validation tidak memaksa pasangan sisi jika requiredSlots tidak meminta sisi", () => {
  const photos = [
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "front", confidence: 0.86 },
      plate_ocr: { status: "read", normalized: "B1234XYZ", candidates: ["B1234XYZ"], confidence: 0.9 }
    }, {
      slot: "frontView",
      plateNumber: "B1234XYZ"
    }),
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "rear", confidence: 0.86 },
      plate_ocr: { status: "read", normalized: "B1234XYZ", candidates: ["B1234XYZ"], confidence: 0.9 }
    }, {
      slot: "backView",
      plateNumber: "B1234XYZ"
    })
  ].map((result, index) => ({
    fileId: `front_back_${index + 1}`,
    ...result
  }));

  const result = applyFastVehiclePhotoSetValidation(photos, {
    requiredSlots: ["frontView", "backView"]
  });

  assert.equal(result.set_validation.status, "pass");
  assert.equal(result.decision.result, "accept");
});

test("set validation menerima requiredSlots alias legacy front back left right", () => {
  const photos = [
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "front", confidence: 0.86 },
      plate_ocr: { status: "read", normalized: "B1234XYZ", candidates: ["B1234XYZ"], confidence: 0.9 }
    }, {
      slot: "frontView",
      plateNumber: "B1234XYZ"
    }),
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "rear", confidence: 0.86 },
      plate_ocr: { status: "read", normalized: "B1234XYZ", candidates: ["B1234XYZ"], confidence: 0.9 }
    }, {
      slot: "backView",
      plateNumber: "B1234XYZ"
    }),
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "left_side", confidence: 0.86 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "leftView",
      plateNumber: ""
    }),
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "right_side", confidence: 0.86 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "rightView",
      plateNumber: ""
    })
  ].map((result, index) => ({
    fileId: `legacy_required_${index + 1}`,
    ...result
  }));

  const result = applyFastVehiclePhotoSetValidation(photos, {
    requiredSlots: ["front", "back", "left", "right"]
  });

  assert.equal(result.set_validation.status, "pass");
  assert.equal(result.decision.result, "accept");
});

test("set validation tidak memaksa side pair untuk foto sisi opsional", () => {
  const photos = [
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "front", confidence: 0.86 },
      plate_ocr: { status: "read", normalized: "B1234XYZ", candidates: ["B1234XYZ"], confidence: 0.9 }
    }, {
      slot: "frontView",
      plateNumber: "B1234XYZ"
    }),
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "rear", confidence: 0.86 },
      plate_ocr: { status: "read", normalized: "B1234XYZ", candidates: ["B1234XYZ"], confidence: 0.9 }
    }, {
      slot: "backView",
      plateNumber: "B1234XYZ"
    }),
    applyFastVehicleScreenRules({
      view_detection: { detected_view: "left_side", confidence: 0.86 },
      plate_ocr: { status: "unknown", normalized: "", candidates: [] }
    }, {
      slot: "leftView",
      plateNumber: ""
    })
  ].map((result, index) => ({
    fileId: `optional_side_${index + 1}`,
    ...result
  }));

  const result = applyFastVehiclePhotoSetValidation(photos, {
    requiredSlots: ["frontView", "backView"]
  });

  assert.equal(result.set_validation.status, "pass");
  assert.equal(result.decision.result, "accept");
});

test("HTTP fast set endpoint menerima set production minimal yang lengkap", async (t) => {
  await skipIfFastServiceUnavailable(t);
  const frontPath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Depan.jpeg");
  const rearPath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Belakang.jpeg");
  const leftPath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Kiri.jpeg");
  const rightPath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Kanan.jpeg");
  if (![frontPath, rearPath, leftPath, rightPath].every(existsSync)) t.skip("sample production Ahmad set minimal tidak tersedia di mesin ini");

  const response = await fetch(FAST_SET_OCR_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      photos: [
        { fileId: "front", declaredData: { slot: "frontView", vehicleType: "Mobil Penumpang", plateNumber: "B1931RKA" }, imageDataUrl: imageDataUrl(frontPath) },
        { fileId: "rear", declaredData: { slot: "backView", vehicleType: "Mobil Penumpang", plateNumber: "B1931RKA" }, imageDataUrl: imageDataUrl(rearPath) },
        { fileId: "left", declaredData: { slot: "leftView", vehicleType: "Mobil Penumpang", plateNumber: "" }, imageDataUrl: imageDataUrl(leftPath) },
        { fileId: "right", declaredData: { slot: "rightView", vehicleType: "Mobil Penumpang", plateNumber: "" }, imageDataUrl: imageDataUrl(rightPath) }
      ]
    })
  });
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.set_validation.status, "pass");
  assert.equal(result.decision.result, "accept");
  assert.equal(result.photos.length, 4);
});

test("HTTP fast set endpoint menerima requiredSlots alias legacy", async (t) => {
  await skipIfFastServiceUnavailable(t);
  const frontPath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Depan.jpeg");
  const rearPath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Belakang.jpeg");
  if (![frontPath, rearPath].every(existsSync)) t.skip("sample production Ahmad front/back tidak tersedia di mesin ini");

  const response = await fetch(FAST_SET_OCR_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      requiredSlots: ["front", "back"],
      photos: [
        { fileId: "front", declaredData: { slot: "frontView", vehicleType: "Mobil Penumpang", plateNumber: "B1931RKA" }, imageDataUrl: imageDataUrl(frontPath) },
        { fileId: "rear", declaredData: { slot: "backView", vehicleType: "Mobil Penumpang", plateNumber: "B1931RKA" }, imageDataUrl: imageDataUrl(rearPath) }
      ]
    })
  });
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.set_validation.status, "pass");
  assert.equal(result.decision.result, "accept");
});

test("HTTP fast endpoint default tidak menjalankan OCR plat", async (t) => {
  await skipIfFastServiceUnavailable(t);
  const frontPath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Depan.jpeg");
  if (!existsSync(frontPath)) t.skip("sample production Ahmad depan tidak tersedia di mesin ini");

  const response = await fetch(FAST_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      declaredData: { slot: "frontView", vehicleType: "Mobil Penumpang", plateNumber: "" },
      imageDataUrl: imageDataUrl(frontPath)
    })
  });
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.plateOcrEnabled, false);
  assert.equal(result.plate_validation.status, "not_required");
  assert.match(result.plate_validation.reason, /OCR plat dinonaktifkan/);
});

test("HTTP fast OCR endpoint menolak frontView tanpa nomor polisi input", async (t) => {
  await skipIfFastServiceUnavailable(t);
  const frontPath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Depan.jpeg");
  if (!existsSync(frontPath)) t.skip("sample production Ahmad depan tidak tersedia di mesin ini");

  const response = await fetch(FAST_OCR_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      declaredData: { slot: "frontView", vehicleType: "Mobil Penumpang", plateNumber: "" },
      imageDataUrl: imageDataUrl(frontPath)
    })
  });
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.plateOcrEnabled, true);
  assert.equal(result.plate_validation.status, "fail");
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /nomor polisi input wajib diisi/);
});

test("HTTP fast set endpoint menolak slot duplikat", async (t) => {
  await skipIfFastServiceUnavailable(t);
  const rightPath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Kanan.jpeg");
  if (!existsSync(rightPath)) t.skip("sample production Ahmad kanan tidak tersedia di mesin ini");

  const response = await fetch(FAST_SET_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      photos: [
        { fileId: "right_1", declaredData: { slot: "rightView", vehicleType: "Mobil Penumpang", plateNumber: "" }, imageDataUrl: imageDataUrl(rightPath) },
        { fileId: "right_2", declaredData: { slot: "rightView", vehicleType: "Mobil Penumpang", plateNumber: "" }, imageDataUrl: imageDataUrl(rightPath) }
      ]
    })
  });
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.set_validation.status, "fail");
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /slot foto duplikat: rightView/);
});

test("HTTP fast set endpoint menolak side pair yang tidak lengkap", async (t) => {
  await skipIfFastServiceUnavailable(t);
  const leftPath = join(PRODUCTION_ROOT, "Ahmad Muhajir", "2025-02-17 - 703.601.110.25.00060-666-000", "1_Input", "Foto Tampak Kiri.jpeg");
  if (!existsSync(leftPath)) t.skip("sample production Ahmad kiri tidak tersedia di mesin ini");

  const response = await fetch(FAST_SET_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      photos: [
        { fileId: "left_only", declaredData: { slot: "leftView", vehicleType: "Mobil Penumpang", plateNumber: "" }, imageDataUrl: imageDataUrl(leftPath) }
      ]
    })
  });
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.set_validation.status, "fail");
  assert.equal(result.decision.result, "retake_photo");
  assert.match(result.decision.reason, /pasangan foto sisi belum lengkap/);
});

test("HTTP fast set endpoint menolak payload foto tanpa imageDataUrl", async (t) => {
  await skipIfFastServiceUnavailable(t);

  const response = await fetch(FAST_SET_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      photos: [
        { fileId: "bad_photo", declaredData: { slot: "frontView", vehicleType: "Mobil Penumpang", plateNumber: "B1234XYZ" } }
      ]
    })
  });
  const result = await response.json();

  assert.equal(response.status, 400);
  assert.match(result.message, /imageDataUrl wajib diisi/);
});

test("HTTP fast set endpoint menolak requiredSlots kosong", async (t) => {
  await skipIfFastServiceUnavailable(t);
  const response = await fetch(FAST_SET_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      requiredSlots: [],
      photos: [
        { fileId: "bad_required_slots", declaredData: { slot: "frontView", vehicleType: "Mobil Penumpang", plateNumber: "B1234XYZ" }, imageDataUrl: "data:image/jpeg;base64,AAAA" }
      ]
    })
  });
  const result = await response.json();

  assert.equal(response.status, 400);
  assert.match(result.message, /requiredSlots wajib berisi minimal 1 slot/);
});

test("HTTP fast set endpoint menolak requiredSlots tidak dikenal", async (t) => {
  await skipIfFastServiceUnavailable(t);
  const response = await fetch(FAST_SET_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      requiredSlots: ["frontView", "randomSlot"],
      photos: [
        { fileId: "bad_required_slots", declaredData: { slot: "frontView", vehicleType: "Mobil Penumpang", plateNumber: "B1234XYZ" }, imageDataUrl: "data:image/jpeg;base64,AAAA" }
      ]
    })
  });
  const result = await response.json();

  assert.equal(response.status, 400);
  assert.match(result.message, /requiredSlots tidak dikenal: randomSlot/);
});
