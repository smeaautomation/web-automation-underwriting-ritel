import test from "node:test";
import assert from "node:assert/strict";
import { aggregateVehiclePhotoResults, applyVehicleDamageRules } from "./vehicle-damage-rules.mjs";

test("slot depan dengan foto blur harus retake blocking", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "front",
    plate_visible: true,
    quality: "poor",
    quality_issues: ["blur parah"]
  }, {
    slot: "frontView"
  });

  assert.equal(ruled.decision.result, "retake_photo");
  assert.equal(ruled.decision.blocking, true);
  assert.equal(ruled.photo_validity.status, "fail");
});

test("slot depan tapi foto sisi kanan harus retake", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "right_side",
    plate_visible: true,
    quality: "good"
  }, {
    slot: "frontView"
  });

  assert.equal(ruled.view_validation.status, "fail");
  assert.equal(ruled.decision.result, "retake_photo");
  assert.match(ruled.decision.reason, /slot meminta front/);
});

test("slot kanan dengan view unknown harus retake, tidak boleh dianggap sesuai slot", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "unknown",
    quality: "good"
  }, {
    slot: "rightView"
  });

  assert.equal(ruled.view_validation.status, "fail");
  assert.equal(ruled.decision.result, "retake_photo");
  assert.match(ruled.decision.reason, /angle foto tidak dapat dipastikan/);
});

test("slot depan dengan OCR plat berbeda harus retake", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "front",
    plate_visible: true,
    plate_ocr: {
      text: "B 9876 ABC",
      normalized: "B9876ABC",
      confidence: 0.82,
      status: "read"
    },
    quality: "good"
  }, {
    slot: "frontView",
    plateNumber: "B 1234 XYZ"
  });

  assert.equal(ruled.plate_validation.status, "fail");
  assert.equal(ruled.photo_validity.status, "pass");
  assert.equal(ruled.view_validation.status, "pass");
  assert.equal(ruled.decision.result, "retake_photo");
  assert.match(ruled.decision.reason, /plat nomor input B1234XYZ tidak sama/);

  const validityRow = ruled.decision_table.find((row) => row.object === "Validitas Foto");
  const viewRow = ruled.decision_table.find((row) => row.object === "View/Angle");
  const plateRow = ruled.decision_table.find((row) => row.object === "Nomor Polisi");
  assert.equal(validityRow.result, "pass");
  assert.equal(viewRow.result, "pass");
  assert.equal(plateRow.result, "fail");
});

test("decision table menampilkan kecocokan nomor polisi", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "front",
    plate_visible: true,
    plate_ocr: {
      text: "B 1234 XYZ",
      normalized: "B1234XYZ",
      confidence: 0.9,
      status: "read"
    },
    quality: "good"
  }, {
    slot: "frontView",
    plateNumber: "B 1234 XYZ"
  });

  const plateRow = ruled.decision_table.find((row) => row.object === "Nomor Polisi");
  assert.equal(ruled.plate_validation.status, "pass");
  assert.equal(plateRow.input, "B1234XYZ");
  assert.equal(plateRow.vision, "B1234XYZ");
  assert.equal(plateRow.result, "pass");
});

test("OCR plat menerima karakter suffix yang sering tertukar", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "front",
    plate_visible: true,
    plate_ocr: {
      text: "B 1035 D0T",
      normalized: "B1035D0T",
      confidence: 0.9,
      status: "read"
    },
    quality: "good"
  }, {
    slot: "frontView",
    plateNumber: "B 1035 DOT"
  });

  assert.equal(ruled.plate_validation.status, "pass");
  assert.match(ruled.plate_validation.reason, /normalisasi karakter OCR/);
});

test("OCR plat yang kehilangan huruf wilayah tetapi angka dan suffix cocok menjadi partial match", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "front",
    plate_visible: true,
    plate_ocr: {
      text: "2595 SRZ",
      normalized: "2595SRZ",
      confidence: 0.97,
      status: "read"
    },
    quality: "good"
  }, {
    slot: "frontView",
    plateNumber: "B 2595 SRZ"
  });

  assert.equal(ruled.plate_validation.status, "partial_match");
  assert.match(ruled.plate_validation.reason, /kehilangan prefix wilayah/);
  assert.equal(ruled.decision.result, "manual_survey");
  assert.match(ruled.decision.reason, /kehilangan prefix wilayah/);
});

test("OCR plat yang hanya membaca prefix dan angka menjadi partial match", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "front",
    plate_visible: true,
    plate_ocr: {
      text: "BH 1305",
      normalized: "BH1305",
      confidence: 0.86,
      status: "read"
    },
    quality: "good"
  }, {
    slot: "frontView",
    plateNumber: "BH 1305 GD"
  });

  assert.equal(ruled.plate_validation.status, "partial_match");
  assert.equal(ruled.decision.result, "manual_survey");
});

test("decision table View/Angle harus fail saat view mismatch", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "right_side",
    plate_visible: true,
    quality: "good"
  }, {
    slot: "leftView"
  });

  const viewRow = ruled.decision_table.find((row) => row.object === "View/Angle");
  assert.equal(ruled.view_validation.status, "fail");
  assert.equal(viewRow.result, "fail");
});

test("side kiri/kanan boleh warning nonblocking jika allowSideSwap aktif", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "left_side",
    quality: "good"
  }, {
    slot: "rightView",
    allowSideSwap: true
  });

  assert.equal(ruled.view_validation.status, "pass");
  assert.equal(ruled.decision.result, "accept");
  assert.deepEqual(ruled.underwritingRules.flags, ["side_orientation_warning"]);
});

test("damage screening mode tidak blocking untuk mismatch antar foto eksterior", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "rear",
    plate_visible: true,
    quality: "good"
  }, {
    slot: "frontView",
    damageScreeningOnly: true
  });

  assert.equal(ruled.view_validation.status, "pass");
  assert.equal(ruled.decision.result, "accept");
  assert.deepEqual(ruled.underwritingRules.flags, ["exterior_view_warning"]);
});

test("slot depan menerima front angle jika masih memperlihatkan sisi depan", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "front_angle",
    plate_visible: true,
    quality: "good"
  }, {
    slot: "frontView"
  });

  assert.equal(ruled.view_validation.status, "pass");
  assert.equal(ruled.decision.result, "accept");
});

test("lecet minor di bumper depan menjadi accept with note", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "front",
    plate_visible: true,
    quality: "acceptable",
    detected_parts: ["front_bumper", "hood", "headlight_left"],
    damages: [
      {
        part: "front_bumper",
        type: "scratch",
        severity: "minor",
        confidence: 0.82,
        evidence: "lecet tipis di bumper depan kiri"
      }
    ]
  }, {
    slot: "frontView"
  });

  assert.equal(ruled.photo_validity.status, "pass");
  assert.equal(ruled.damage_assessment.status, "minor_damage");
  assert.equal(ruled.decision.result, "accept_with_note");
  assert.equal(ruled.decision.blocking, false);
});

test("lecet minor confidence rendah tidak mengubah keputusan", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "front",
    plate_visible: true,
    quality: "acceptable",
    damages: [
      {
        part: "front_bumper",
        type: "scratch",
        severity: "minor",
        confidence: 0.52,
        evidence: "kemungkinan lecet kecil, bukti kurang kuat"
      }
    ]
  }, {
    slot: "frontView"
  });

  assert.equal(ruled.damage_assessment.status, "clean");
  assert.equal(ruled.damage_assessment.ignored_damages.length, 1);
  assert.equal(ruled.decision.result, "accept");
});

test("baret memanjang sisi kiri menjadi existing damage note walau confidence sedang", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "left_side",
    quality: "acceptable",
    damages: [
      {
        part: "unknown",
        type: "scratch",
        severity: "minor",
        confidence: 0.62,
        evidence: "Terlihat gores/lecet tipis memanjang di area bawah pintu sisi kiri dan side skirt."
      }
    ]
  }, {
    slot: "leftView"
  });

  assert.equal(ruled.damage_assessment.status, "minor_damage");
  assert.equal(ruled.damage_assessment.damages[0].part, "left_side_panel");
  assert.equal(ruled.decision.result, "accept_with_note");
});

test("panel inspection damaged ikut menjadi damage evidence", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "left_side",
    quality: "good",
    panel_inspection: [
      {
        part: "left_rear_door",
        status: "damaged",
        damage_type: "scratch",
        severity: "minor",
        confidence: 0.74,
        evidence: "baret horizontal terlihat pada pintu belakang kiri"
      }
    ]
  }, {
    slot: "leftView"
  });

  assert.equal(ruled.damage_assessment.status, "minor_damage");
  assert.equal(ruled.damage_assessment.damages[0].part, "left_rear_door");
  assert.equal(ruled.decision.result, "accept_with_note");
});

test("cannot determine non-kritis pada foto valid tidak otomatis manual survey", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "right_side",
    quality: "good",
    cannot_determine: ["detail panel bawah tidak sepenuhnya jelas"]
  }, {
    slot: "rightView"
  });

  assert.equal(ruled.damage_assessment.status, "clean");
  assert.equal(ruled.decision.result, "accept");
});

test("lampu pecah menjadi manual survey", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "front",
    plate_visible: true,
    quality: "good",
    damages: [
      {
        part: "headlight_left",
        type: "broken",
        confidence: 0.86,
        evidence: "lampu depan kiri pecah"
      }
    ]
  }, {
    slot: "frontView"
  });

  assert.equal(ruled.damage_assessment.highest_severity, "severe");
  assert.equal(ruled.decision.result, "manual_survey");
});

test("dashboard slot tanpa odometer harus retake", () => {
  const ruled = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "interior_dashboard",
    odometer_visible: false,
    quality: "good"
  }, {
    slot: "dashboardView"
  });

  assert.equal(ruled.decision.result, "retake_photo");
  assert.match(ruled.decision.reason, /odometer/);
});

test("agregasi kendaraan memprioritaskan retake slot blocking", () => {
  const good = applyVehicleDamageRules({
    vehicle_visible: true,
    detected_view: "rear",
    plate_visible: true,
    quality: "good"
  }, { slot: "backView" });
  const bad = applyVehicleDamageRules({
    vehicle_visible: false,
    detected_view: "unknown",
    quality: "poor"
  }, { slot: "frontView" });

  const aggregate = aggregateVehiclePhotoResults([good, bad]);
  assert.equal(aggregate.vehicle_result, "retake_photo");
  assert.deepEqual(aggregate.blocking_slots, ["frontView"]);
  assert.equal(aggregate.next_action, "retake_blocking_photos");
});
