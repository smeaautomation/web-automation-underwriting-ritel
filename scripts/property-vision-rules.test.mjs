import test from "node:test";
import assert from "node:assert/strict";
import { applyPropertyEvidenceRules } from "./property-vision-rules.mjs";

test("rumah tinggal dengan warung menjadi mixed-use manual review", () => {
  const ruled = applyPropertyEvidenceRules({
    building_visible: true,
    photo_quality: "good",
    residential_evidence: ["fasad rumah", "teras hunian"],
    business_evidence: ["etalase warung", "rak sembako"],
    wall_material: "beton",
    roof_material: "genteng",
    material_visibility: "clear",
    evidence_confidence: 0.82
  }, {
    occupancy: "Rumah tinggal",
    constructionClass: "Kelas 1"
  });

  assert.equal(ruled.result.detected_business_activity, true);
  assert.equal(ruled.result.occupancy_match, "partial");
  assert.equal(ruled.result.recommendation, "manual_review");
  assert.ok(ruled.result.hazard_flags.includes("mixed_use_property"));
});

test("rumah tinggal dengan jual bensin menjadi reject screening", () => {
  const ruled = applyPropertyEvidenceRules({
    building_visible: true,
    photo_quality: "acceptable",
    residential_evidence: ["teras rumah"],
    business_evidence: ["pertamini di depan rumah"],
    hazard_evidence: ["jeriken bensin terlihat"],
    wall_material: "beton",
    roof_material: "genteng",
    material_visibility: "clear",
    evidence_confidence: 0.8
  }, {
    occupancy: "Rumah tinggal",
    constructionClass: "Kelas 1"
  });

  assert.equal(ruled.result.occupancy_match, "mismatch");
  assert.equal(ruled.result.recommendation, "reject");
  assert.ok(ruled.result.hazard_flags.includes("fuel_sales"));
});

test("input Kelas 1 dengan bambu dominan menjadi Kelas 3 mismatch", () => {
  const ruled = applyPropertyEvidenceRules({
    building_visible: true,
    photo_quality: "good",
    residential_evidence: ["bangunan hunian"],
    wall_material: "bambu/gedek dominan",
    roof_material: "rumbia",
    material_visibility: "clear",
    evidence_confidence: 0.86
  }, {
    occupancy: "Rumah tinggal",
    constructionClass: "Kelas 1"
  });

  assert.equal(ruled.result.visual_construction_class, "Kelas 3");
  assert.equal(ruled.result.construction_class_match, "mismatch");
  assert.equal(ruled.result.recommendation, "manual_review");
});

test("material tidak jelas tidak boleh ditebak sebagai Kelas 1", () => {
  const ruled = applyPropertyEvidenceRules({
    building_visible: true,
    photo_quality: "acceptable",
    residential_evidence: ["bangunan rumah terlihat dari jauh"],
    wall_material: "unknown",
    roof_material: "unknown",
    material_visibility: "partial",
    cannot_determine: ["material dinding", "struktur penunjang"],
    evidence_confidence: 0.5
  }, {
    occupancy: "Rumah tinggal",
    constructionClass: "Kelas 1"
  });

  assert.equal(ruled.result.visual_construction_class, "unknown");
  assert.equal(ruled.result.construction_class_match, "unknown");
  assert.equal(ruled.result.recommendation, "manual_review");
});

test("foto bukan properti harus retake", () => {
  const ruled = applyPropertyEvidenceRules({
    building_visible: false,
    photo_quality: "poor",
    cannot_determine: ["tidak ada bangunan"],
    evidence_confidence: 0.9
  }, {
    occupancy: "Rumah tinggal",
    constructionClass: "Kelas 1"
  });

  assert.equal(ruled.result.is_property_photo, false);
  assert.equal(ruled.result.recommendation, "retake_photo");
  assert.equal(ruled.levels.validity_gate.status, "fail");
  assert.equal(ruled.levels.underwriting_decision.final_recommendation, "retake_photo");
  assert.ok(ruled.result.hazard_flags.includes("non_property_photo"));
});

test("input toko dengan bukti bengkel tidak menjadi okupasi unknown", () => {
  const ruled = applyPropertyEvidenceRules({
    building_visible: true,
    photo_quality: "good",
    business_evidence: ["signage bengkel mobil", "area servis kendaraan"],
    hazard_evidence: ["aktivitas bengkel"],
    wall_material: "beton",
    roof_material: "metal",
    material_visibility: "partial",
    evidence_confidence: 0.82
  }, {
    occupancy: "Toko",
    constructionClass: "Kelas 1"
  });

  assert.equal(ruled.result.visual_occupancy, "Bengkel");
  assert.equal(ruled.result.occupancy_match, "partial");
  assert.equal(ruled.result.recommendation, "manual_review");
});

test("submitted occupancy sekolah cocok dengan bukti PAUD", () => {
  const ruled = applyPropertyEvidenceRules({
    building_visible: true,
    photo_quality: "good",
    business_evidence: ["signage PAUD", "area sekolah anak"],
    wall_material: "beton",
    roof_material: "genteng",
    material_visibility: "partial",
    evidence_confidence: 0.8
  }, {
    occupancy: "Kantor",
    submittedOccupancy: "Sekolah",
    constructionClass: "Kelas 1"
  });

  assert.equal(ruled.result.visual_occupancy, "Sekolah");
  assert.equal(ruled.result.occupancy_match, "match");
});

test("slot tampak depan gagal kalau view bukan depan", () => {
  const ruled = applyPropertyEvidenceRules({
    building_visible: true,
    photo_quality: "good",
    property_view: "side",
    residential_evidence: ["sisi bangunan rumah"],
    wall_material: "beton",
    roof_material: "genteng",
    material_visibility: "partial",
    evidence_confidence: 0.75
  }, {
    occupancy: "Rumah tinggal",
    submittedOccupancy: "Rumah tinggal",
    constructionClass: "Kelas 1",
    requestedView: "front"
  });

  assert.equal(ruled.levels.validity_gate.status, "pass");
  assert.equal(ruled.levels.view_consistency_gate.status, "fail");
  assert.equal(ruled.levels.underwriting_decision.final_recommendation, "retake_photo");
});

test("submitted occupancy SPBU cocok dengan bukti fuel station", () => {
  const ruled = applyPropertyEvidenceRules({
    building_visible: true,
    photo_quality: "good",
    business_evidence: ["kanopi SPBU", "pompa fuel station"],
    hazard_evidence: ["area pengisian bensin"],
    wall_material: "beton",
    roof_material: "metal",
    material_visibility: "partial",
    evidence_confidence: 0.86
  }, {
    occupancy: "Toko",
    submittedOccupancy: "SPBU",
    constructionClass: "Kelas 1"
  });

  assert.equal(ruled.result.visual_occupancy, "SPBU");
  assert.equal(ruled.result.occupancy_match, "match");
  assert.ok(ruled.result.hazard_flags.includes("fuel_sales"));
});

test("visual object type diprioritaskan atas hazard sekitar", () => {
  const ruled = applyPropertyEvidenceRules({
    building_visible: true,
    photo_quality: "good",
    visual_object_type: "school/PAUD/TK",
    business_evidence: ["signage TK Puri Hasana", "gerobak minuman di depan sekolah"],
    hazard_evidence: ["kabel udara dekat bangunan"],
    wall_material: "beton",
    roof_material: "genteng",
    material_visibility: "partial",
    evidence_confidence: 0.88
  }, {
    occupancy: "Kantor",
    submittedOccupancy: "Sekolah",
    constructionClass: "Kelas 1"
  });

  assert.equal(ruled.result.visual_occupancy, "Sekolah");
  assert.equal(ruled.result.occupancy_match, "match");
});
