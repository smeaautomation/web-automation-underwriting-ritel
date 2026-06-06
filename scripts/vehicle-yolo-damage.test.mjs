import test from "node:test";
import assert from "node:assert/strict";
import { applyVehicleDamageRules } from "./vehicle-damage-rules.mjs";
import { buildYoloVehicleEvidence, normalizeYoloDamageDetections } from "./vehicle-yolo-damage.mjs";

test("YOLO scratch pada foto sisi kiri menjadi existing damage note", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: { detected_view: "left_side", confidence: 0.9 },
    detections: [
      {
        class_name: "scratch",
        confidence: 0.78,
        box: [430, 430, 900, 520],
        mask_area_ratio: 0.018
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "leftView",
    requiredView: "left_side"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "leftView" });

  assert.equal(evidence.damages[0].type, "scratch");
  assert.equal(evidence.damages[0].severity, "minor");
  assert.equal(ruled.damage_assessment.status, "minor_damage");
  assert.equal(ruled.decision.result, "accept_with_note");
});

test("YOLO dent pada foto sisi kanan menjadi manual survey", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: { detected_view: "right_side", confidence: 0.9 },
    detections: [
      {
        class_name: "dent",
        confidence: 0.72,
        box: [520, 300, 780, 490],
        mask_area_ratio: 0.026
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "rightView",
    requiredView: "right_side"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "rightView" });

  assert.equal(evidence.damages[0].type, "dent");
  assert.equal(evidence.damages[0].severity, "moderate");
  assert.equal(ruled.damage_assessment.status, "moderate_damage");
  assert.equal(ruled.decision.result, "manual_survey");
});

test("YOLO damage di tepi belakang foto samping dipetakan ke rear fender", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 960 },
    detections: [
      {
        class_name: "dent",
        confidence: 0.68,
        box: [1244, 693, 1279, 734],
        mask_area_ratio: 0.001
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "leftView",
    requiredView: "left_side"
  });

  assert.equal(evidence.damages[0].part, "rear_left_fender");
});

test("YOLO false positive di luar body kendaraan samping diabaikan", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 3472, height: 2604 },
    view_detection: { detected_view: "left_side", confidence: 0.9 },
    detections: [
      {
        class_name: "scratch",
        confidence: 0.84,
        box: [2001.1, 1818.67, 2576.55, 1986.28],
        mask_area_ratio: 0.011
      },
      {
        class_name: "crack",
        confidence: 0.77,
        box: [0, 1076.66, 91.1, 1181.08],
        mask_area_ratio: 0.001
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "leftView",
    requiredView: "left_side"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "leftView" });

  assert.deepEqual(evidence.damages.map((damage) => damage.type), ["scratch"]);
  assert.equal(evidence.damages[0].part, "left_rear_door");
  assert.equal(evidence.yolo_damage_screening.ignored_detections.length, 1);
  assert.equal(ruled.decision.result, "accept_with_note");
});

test("YOLO full-image scratch pada band moulding pintu samping diabaikan", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 4000, height: 3000 },
    view_detection: { detected_view: "left_side", confidence: 0.9 },
    detections: [
      {
        class_name: "scratch",
        confidence: 0.84,
        box: [2001, 1818, 2576, 1986],
        source_crop: "full"
      },
      {
        class_name: "scratch",
        confidence: 0.52,
        box: [2383, 1905, 2790, 1933],
        source_crop: "quarter_to_rear_door_enhanced"
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "leftView",
    requiredView: "left_side"
  });

  assert.deepEqual(evidence.damages.map((damage) => damage.part), ["left_rear_door", "rear_left_fender"]);
  assert.equal(evidence.yolo_damage_screening.ignored_detections.length, 1);
});

test("YOLO scratch yang melintasi pintu belakang dan quarter menghasilkan dua part", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 4000, height: 3000 },
    view_detection: { detected_view: "left_side", confidence: 0.9 },
    detections: [
      {
        class_name: "scratch",
        confidence: 0.52,
        box: [2383, 1905, 2790, 1933],
        mask_area_ratio: 0.003,
        source_crop: "rear_quarter_enhanced"
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "leftView",
    requiredView: "left_side"
  });

  assert.deepEqual(evidence.damages.map((damage) => damage.part), ["left_rear_door", "rear_left_fender"]);
  assert.equal(evidence.damages[0].type, "scratch");
  assert.equal(evidence.damages[1].type, "scratch");

  const ruled = applyVehicleDamageRules(evidence, { slot: "leftView" });
  assert.deepEqual(ruled.damage_assessment.damages.map((damage) => damage.part), ["left_rear_door", "rear_left_fender"]);
  assert.equal(ruled.decision.result, "accept_with_note");
});

test("YOLO dedupe memilih scratch memanjang dibanding titik kecil confidence sedikit lebih tinggi", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 4000, height: 3000 },
    detections: [
      {
        class_name: "scratch",
        confidence: 0.54,
        box: [2240, 2015, 2278, 2065],
        source_crop: "quarter_to_rear_door_enhanced"
      },
      {
        class_name: "scratch",
        confidence: 0.52,
        box: [2383, 1905, 2790, 1933],
        source_crop: "quarter_to_rear_door_enhanced"
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "leftView",
    requiredView: "left_side"
  });
  const rearDoorDamage = evidence.damages.find((damage) => damage.part === "left_rear_door");

  assert.match(rearDoorDamage.evidence, /memanjang/);
  assert.equal(rearDoorDamage.confidence, 0.52);
});

test("YOLO tanpa deteksi tidak membuat damage palsu", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: { detected_view: "front", confidence: 0.9 },
    detections: []
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "frontView",
    requiredView: "front"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "frontView" });

  assert.deepEqual(evidence.damages, []);
  assert.equal(ruled.damage_assessment.status, "clean");
  assert.equal(ruled.decision.result, "accept");
});

test("YOLO label part headlight normal tidak dianggap lampu pecah", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: { detected_view: "front", confidence: 0.9 },
    detections: [
      {
        class_name: "headlight",
        confidence: 0.91,
        box: [170, 350, 320, 450],
        mask_area_ratio: 0.012
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "frontView",
    requiredView: "front"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "frontView" });

  assert.deepEqual(evidence.damages, []);
  assert.equal(ruled.damage_assessment.status, "clean");
  assert.equal(ruled.decision.result, "accept");
});

test("YOLO label part wheel normal tidak dianggap ban rusak", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: { detected_view: "left_side", confidence: 0.9 },
    detections: [
      {
        class_name: "wheel",
        confidence: 0.91,
        box: [220, 500, 360, 680],
        mask_area_ratio: 0.018
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "leftView",
    requiredView: "left_side"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "leftView" });

  assert.deepEqual(evidence.damages, []);
  assert.equal(ruled.damage_assessment.status, "clean");
  assert.equal(ruled.decision.result, "accept");
});

test("YOLO flat tire tetap menjadi severe damage", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: { detected_view: "left_side", confidence: 0.9 },
    detections: [
      {
        class_name: "flat tire",
        confidence: 0.91,
        box: [220, 500, 360, 680],
        mask_area_ratio: 0.018
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "leftView",
    requiredView: "left_side"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "leftView" });

  assert.equal(evidence.damages[0].type, "broken");
  assert.equal(ruled.damage_assessment.status, "severe_damage");
  assert.equal(ruled.decision.result, "manual_survey");
});

test("YOLO broken headlight tetap menjadi severe damage", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: { detected_view: "front", confidence: 0.9 },
    detections: [
      {
        class_name: "broken headlight",
        confidence: 0.91,
        box: [170, 350, 320, 450],
        mask_area_ratio: 0.012
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "frontView",
    requiredView: "front"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "frontView" });

  assert.equal(evidence.damages[0].type, "broken");
  assert.equal(ruled.damage_assessment.status, "severe_damage");
  assert.equal(ruled.decision.result, "manual_survey");
});

test("YOLO glass shatter confidence sedang diabaikan karena sering berupa pantulan kaca", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 900, height: 1600 },
    view_detection: { detected_view: "front", confidence: 0.9 },
    detections: [
      {
        class_name: "glass shatter",
        confidence: 0.77,
        box: [165, 551, 655, 695],
        mask_area_ratio: 0.046
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "frontView",
    requiredView: "front"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "frontView" });

  assert.equal(ruled.damage_assessment.status, "clean");
  assert.equal(ruled.damage_assessment.ignored_damages.length, 1);
  assert.equal(ruled.decision.result, "accept");
});

test("YOLO view detection menolak foto sisi kanan ketika slot sisi kiri", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: {
      detected_view: "right_side",
      confidence: 0.82,
      evidence: "tail lamp terlihat di kiri frame sehingga front kendaraan mengarah kanan"
    },
    detections: []
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "leftView",
    requiredView: "left_side"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "leftView" });

  assert.equal(evidence.detected_view, "right_side");
  assert.equal(ruled.view_validation.status, "fail");
  assert.equal(ruled.decision.result, "retake_photo");
  assert.match(ruled.decision.reason, /slot meminta left_side/);
});

test("YOLO view detection menolak foto samping ketika slot depan", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: {
      detected_view: "right_side",
      confidence: 0.82,
      evidence: "foto terbaca side view"
    },
    detections: []
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "frontView",
    requiredView: "front"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "frontView" });

  assert.equal(evidence.detected_view, "right_side");
  assert.equal(ruled.view_validation.status, "fail");
  assert.equal(ruled.decision.result, "retake_photo");
});

test("YOLO evidence tidak mengganti detected_view unknown menjadi required view", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: {
      detected_view: "unknown",
      confidence: 0,
      evidence: "angle tidak cukup jelas"
    },
    detections: []
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "rightView",
    requiredView: "right_side"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "rightView" });

  assert.equal(evidence.detected_view, "unknown");
  assert.equal(ruled.decision.result, "retake_photo");
});

test("YOLO evidence boleh mengoreksi false document pada foto depan bila ada plat dan headlight", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: {
      detected_view: "document",
      confidence: 0.84,
      evidence: "false positive area dokumen"
    },
    plate_ocr: {
      text: "B 1035 DOT",
      normalized: "B1035DOT",
      confidence: 0.92,
      status: "read"
    },
    detections: [
      {
        class_name: "scratch",
        confidence: 0.32,
        box: [180, 380, 280, 440],
        part: "headlight_left"
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "frontView",
    requiredView: "front",
    plateNumber: "B 1035 DOT"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "frontView", plateNumber: "B 1035 DOT" });

  assert.equal(evidence.detected_view, "front");
  assert.equal(ruled.view_validation.status, "pass");
});

test("YOLO evidence mengoreksi false dashboard pada slot eksterior bila plat terbaca", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: {
      detected_view: "interior_dashboard",
      confidence: 0.82,
      evidence: "false positive dashboard dari grille gelap"
    },
    plate_ocr: {
      text: "B 1042 TJL",
      normalized: "B1042TJL",
      confidence: 0.9,
      status: "read"
    },
    detections: []
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "frontView",
    requiredView: "front",
    plateNumber: "B 1042 TJL"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "frontView", plateNumber: "B 1042 TJL" });

  assert.equal(evidence.detected_view, "front");
  assert.equal(ruled.view_validation.status, "pass");
});

test("YOLO evidence mengoreksi false VIN pada slot belakang bila plat terbaca", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: {
      detected_view: "vin",
      confidence: 0.84,
      evidence: "false positive vin dari teks background"
    },
    plate_ocr: {
      text: "B 2907 TMB",
      normalized: "B2907TMB",
      confidence: 0.9,
      status: "read"
    },
    detections: []
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "backView",
    requiredView: "rear",
    plateNumber: "B 2907 TMB"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "backView", plateNumber: "B 2907 TMB" });

  assert.equal(evidence.detected_view, "rear");
  assert.equal(ruled.view_validation.status, "pass");
});

test("YOLO evidence mengoreksi false rear-spare pada slot depan bila OCR plat cocok", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 900, height: 1600 },
    view_detection: {
      detected_view: "rear",
      confidence: 0.84,
      evidence: "ban serep/cover bulat dominan di tengah pintu belakang, sehingga foto diklasifikasi sebagai rear",
      signals: {
        rear_spare_center: [0.51, 0.514],
        rear_spare_radius: 161
      }
    },
    plate_ocr: {
      text: "B 7570 PPB",
      normalized: "B7570PPB",
      confidence: 1,
      status: "read",
      candidates: ["B7570PPB"],
      source_crop: "rear_plate_low_tight",
      box_ratio: [0.124, 0.192, 0.563, 0.285]
    },
    detections: []
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "frontView",
    requiredView: "front",
    plateNumber: "B7570PPB"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "frontView", plateNumber: "B7570PPB" });

  assert.equal(evidence.detected_view, "front");
  assert.equal(ruled.view_validation.status, "pass");
  assert.equal(ruled.plate_validation.status, "pass");
});

test("YOLO evidence membawa hasil OCR plat nomor dari screening", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    plate_ocr: {
      text: "B 2595 SRZ",
      normalized: "B2595SRZ",
      confidence: 0.88,
      status: "read",
      candidates: ["B2595SRZ"]
    },
    detections: []
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "frontView",
    requiredView: "front",
    plateNumber: "B 2595 SRZ"
  });

  assert.equal(evidence.plate_visible, true);
  assert.equal(evidence.plate_ocr.normalized, "B2595SRZ");
});

test("YOLO dashboard view memenuhi slot dashboard dan odometer", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 960 },
    view_detection: {
      detected_view: "interior_dashboard",
      confidence: 0.88,
      evidence: "steering wheel dan instrument cluster terlihat"
    },
    detections: []
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "dashboardView",
    requiredView: "interior_dashboard"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "dashboardView" });

  assert.equal(evidence.detected_view, "interior_dashboard");
  assert.equal(evidence.odometer_visible, true);
  assert.equal(ruled.view_validation.status, "pass");
  assert.equal(ruled.decision.result, "accept");
});

test("YOLO clean dengan hanya ignored detection tidak menjadi low-confidence manual survey", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: { detected_view: "left_side", confidence: 0.88 },
    detections: [
      {
        class_name: "scratch",
        confidence: 0.31,
        box: [2, 300, 30, 360],
        mask_area_ratio: 0.001
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "leftView",
    requiredView: "left_side"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "leftView" });

  assert.equal(evidence.damages.length, 0);
  assert.equal(evidence.yolo_damage_screening.ignored_detections.length, 1);
  assert.equal(ruled.decision.result, "accept");
});

test("YOLO low-confidence damage yang diabaikan tidak membuat clean menjadi manual survey", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: { detected_view: "front", confidence: 0.88 },
    detections: [
      {
        class_name: "scratch",
        confidence: 0.52,
        box: [420, 520, 480, 590],
        mask_area_ratio: 0.002
      }
    ]
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "frontView",
    requiredView: "front"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "frontView" });

  assert.equal(ruled.damage_assessment.status, "clean");
  assert.equal(ruled.damage_assessment.ignored_damages.length, 1);
  assert.equal(ruled.decision.result, "accept");
});

test("YOLO clean dengan confidence view rendah menjadi manual survey", () => {
  const yolo = normalizeYoloDamageDetections({
    image: { width: 1280, height: 720 },
    view_detection: { detected_view: "front", confidence: 0.4 },
    detections: []
  });

  const evidence = buildYoloVehicleEvidence(yolo, {
    slot: "frontView",
    requiredView: "front"
  });
  const ruled = applyVehicleDamageRules(evidence, { slot: "frontView" });

  assert.equal(evidence.evidence_confidence, 0.4);
  assert.equal(ruled.decision.result, "manual_survey");
});
