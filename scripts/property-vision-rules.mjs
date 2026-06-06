export const PROPERTY_HAZARD_FLAGS = [
  "fuel_sales",
  "gas_cylinder_visible",
  "workshop_activity",
  "retail_activity",
  "food_stall",
  "warehouse_stock",
  "flammable_stock",
  "industrial_activity",
  "mixed_use_property",
  "damaged_building",
  "under_construction",
  "poor_maintenance",
  "crowded_exposure",
  "non_property_photo",
  "photo_unclear"
];

const COMBUSTIBLE_PATTERN = /bambu|gedek|anyaman|rumbia|ijuk|terpal|papan|plywood|triplek|kayu\s+dominan|wood\s+dominant|thatch|straw/i;
const LIMITED_WOOD_PATTERN = /kayu|wood|sirap/i;
const NON_COMBUSTIBLE_WALL_PATTERN = /beton|bata|batako|semen|plester|concrete|brick|masonry|metal|baja|steel/i;
const NON_COMBUSTIBLE_ROOF_PATTERN = /genteng|beton|metal|seng|spandek|baja|steel|tile|zinc|concrete/i;
const BUSINESS_PATTERN = /warung|toko|ruko|kios|etalase|rak|dagangan|sembako|bengkel|spbu|pertamini|bensin|tabung|gas|gudang|stok|restoran|rumah makan|usaha|workshop|retail|shop|store|sekolah|paud|gereja|masjid|kantor|office|laboratorium|lab/i;
const FUEL_PATTERN = /bensin|pertamini|spbu|fuel|gasoline|jeriken|jerry/i;
const GAS_PATTERN = /tabung\s+gas|lpg|elpiji|gas cylinder/i;
const WORKSHOP_PATTERN = /bengkel|workshop|repair|alat kerja|kompresor|oli/i;

export function normalizeConstructionClass(value = "") {
  const text = String(value).toLowerCase();
  if (/kelas\s*1|class\s*1|permanent/.test(text)) return "Kelas 1";
  if (/kelas\s*2|class\s*2|semi[_\s-]*permanent/.test(text)) return "Kelas 2";
  if (/kelas\s*3|class\s*3|temporary|lainnya|other|combustible|bambu|rumbia|gedek/.test(text)) return "Kelas 3";
  return "unknown";
}

export function compareConstructionClasses(declaredClass, visualClass) {
  if (declaredClass === "unknown" || visualClass === "unknown") return "unknown";
  return declaredClass === visualClass ? "match" : "mismatch";
}

export function normalizeEvidence(input = {}) {
  const source = input.evidence && typeof input.evidence === "object" ? input.evidence : input;
  return {
    building_visible: Boolean(source.building_visible ?? source.is_property_photo),
    photo_quality: normalizeEnum(source.photo_quality, ["good", "acceptable", "poor"], "poor"),
    property_view: String(source.property_view || source.requested_view || "unknown"),
    residential_evidence: normalizeStringArray(source.residential_evidence),
    business_evidence: normalizeStringArray(source.business_evidence),
    hazard_evidence: normalizeStringArray(source.hazard_evidence),
    hazard_flags: normalizeHazardFlags(source.hazard_flags),
    wall_material: normalizeMaterial(source.wall_material),
    roof_material: normalizeMaterial(source.roof_material),
    floor_material: normalizeMaterial(source.floor_material),
    structural_material: normalizeMaterial(source.structural_material),
    material_visibility: normalizeEnum(source.material_visibility, ["clear", "partial", "not_visible", "unknown"], "unknown"),
    visible_condition: normalizeEnum(source.visible_condition, ["normal", "poor", "damaged", "under_renovation", "unknown"], "unknown"),
    cannot_determine: normalizeStringArray(source.cannot_determine),
    evidence_confidence: normalizeNumber(source.evidence_confidence ?? source.confidence, 0),
    notes: String(source.notes || source.reason || ""),
    visual_object_type: String(source.visual_object_type || source.visual_occupancy || "").trim()
  };
}

export function classifyConstructionFromEvidence(evidence) {
  if (!evidence.building_visible) return "unknown";
  const materials = [
    evidence.wall_material,
    evidence.roof_material,
    evidence.floor_material,
    evidence.structural_material,
    evidence.notes
  ].join(" ");

  if (COMBUSTIBLE_PATTERN.test(materials)) return "Kelas 3";
  if (evidence.material_visibility === "not_visible" || evidence.material_visibility === "unknown") return "unknown";

  const wallLooksSafe = NON_COMBUSTIBLE_WALL_PATTERN.test(evidence.wall_material);
  const roofLooksSafe = NON_COMBUSTIBLE_ROOF_PATTERN.test(evidence.roof_material);
  const hasLimitedWood = LIMITED_WOOD_PATTERN.test(materials);

  if (wallLooksSafe && roofLooksSafe && !hasLimitedWood) return "Kelas 1";
  if ((wallLooksSafe || roofLooksSafe) && hasLimitedWood) return "Kelas 2";
  if (evidence.material_visibility === "partial") return "unknown";
  return "unknown";
}

export function applyPropertyEvidenceRules(aiOutput = {}, declaredData = {}) {
  const evidence = normalizeEvidence(aiOutput);
  const declaredOccupancy = String(declaredData.occupancy || aiOutput.declared_occupancy || "");
  const submittedOccupancy = String(
    declaredData.submittedOccupancy || declaredData.expectedOccupancy || aiOutput.submitted_occupancy || declaredOccupancy || ""
  );
  const declaredConstructionClass = normalizeConstructionClass(declaredData.constructionClass || aiOutput.declared_construction_class);
  const hazards = new Set([...evidence.hazard_flags, ...inferHazardsFromEvidence(evidence)]);
  const hasBusiness = hasBusinessEvidence(evidence);
  const isHome = /rumah|tinggal|kos|apartemen|kondominium|hunian/i.test(declaredOccupancy);
  const visualConstructionClass = normalizeConstructionClass(aiOutput.visual_construction_class) !== "unknown"
    ? normalizeConstructionClass(aiOutput.visual_construction_class)
    : classifyConstructionFromEvidence(evidence);

  let visualOccupancy = "unknown";
  let occupancyMatch = "unknown";
  let recommendation = "manual_review";
  const ruleFlags = [];
  const ruleNotes = [];

  if (!evidence.building_visible) {
    visualOccupancy = "unknown";
    occupancyMatch = "unknown";
    recommendation = "retake_photo";
    hazards.add("non_property_photo");
    ruleFlags.push("not_property_photo");
    ruleNotes.push("foto tidak menunjukkan bangunan/properti secara jelas");
  } else if (isHome && hasBusiness) {
    visualOccupancy = inferBusinessOccupancy(evidence);
    occupancyMatch = hazards.has("fuel_sales") || hazards.has("workshop_activity") ? "mismatch" : "partial";
    recommendation = hazards.has("fuel_sales") ? "reject" : "manual_review";
    hazards.add("mixed_use_property");
    ruleFlags.push("home_with_business_activity");
    ruleNotes.push("input tempat tinggal tetapi bukti visual menunjukkan aktivitas usaha/mixed-use");
  } else if (hasBusiness) {
    visualOccupancy = inferBusinessOccupancy(evidence);
    occupancyMatch = compareOccupancyFromEvidence(submittedOccupancy, visualOccupancy, hazards);
    recommendation = occupancyMatch === "match" ? "pass" : "manual_review";
    ruleFlags.push(`business_occupancy_${occupancyMatch}`);
    if (occupancyMatch !== "match") {
      ruleNotes.push(`judul/input ${submittedOccupancy || "unknown"} tetapi bukti visual menunjukkan ${visualOccupancy}`);
    }
  } else if (isHome && evidence.residential_evidence.length) {
    visualOccupancy = declaredOccupancy || "Rumah tinggal";
    occupancyMatch = "match";
    recommendation = "pass";
  } else if (evidence.building_visible) {
    visualOccupancy = aiOutput.visual_occupancy || "Bangunan terlihat, okupasi tidak cukup bukti";
    occupancyMatch = "unknown";
    recommendation = "manual_review";
    ruleFlags.push("occupancy_not_enough_evidence");
    ruleNotes.push("bangunan terlihat tetapi bukti okupasi belum cukup");
  }

  if (evidence.photo_quality === "poor") {
    recommendation = strongerRecommendation(recommendation, "retake_photo");
    hazards.add("photo_unclear");
    ruleFlags.push("poor_photo_quality");
    ruleNotes.push("kualitas foto belum cukup untuk penilaian");
  }

  const constructionMatch = compareConstructionClasses(declaredConstructionClass, visualConstructionClass);
  if (constructionMatch !== "match") {
    recommendation = strongerRecommendation(recommendation, "manual_review");
    ruleFlags.push(`construction_${constructionMatch}`);
    ruleNotes.push(`input ${declaredConstructionClass}, bukti visual ${visualConstructionClass}`);
  }

  for (const flag of ["fuel_sales", "gas_cylinder_visible", "workshop_activity", "flammable_stock"]) {
    if (hazards.has(flag)) {
      recommendation = strongerRecommendation(recommendation, flag === "fuel_sales" ? "reject" : "manual_review");
      ruleFlags.push(`hazard_${flag}`);
    }
  }

  if (evidence.visible_condition === "damaged" || evidence.visible_condition === "under_renovation") {
    recommendation = strongerRecommendation(recommendation, "manual_review");
    ruleFlags.push(`condition_${evidence.visible_condition}`);
  }

  if (evidence.evidence_confidence > 0 && evidence.evidence_confidence < 0.55) {
    recommendation = strongerRecommendation(recommendation, "manual_review");
    ruleFlags.push("low_evidence_confidence");
  }

  const hazardFlags = [...hazards].filter((flag) => PROPERTY_HAZARD_FLAGS.includes(flag));
  const validityGate = buildValidityGate(evidence, hazardFlags);
  const viewConsistencyGate = buildViewConsistencyGate(evidence, declaredData);
  const result = {
    is_property_photo: evidence.building_visible,
    declared_occupancy: declaredOccupancy,
    visual_occupancy: visualOccupancy,
    occupancy_match: occupancyMatch,
    detected_business_activity: hasBusiness,
    business_activity_type: hasBusiness ? describeBusiness(evidence) : null,
    hazard_flags: hazardFlags,
    declared_construction_class: declaredConstructionClass,
    visual_construction_class: visualConstructionClass,
    construction_class_match: constructionMatch,
    construction_evidence: constructionEvidenceText(evidence),
    construction_confidence: evidence.material_visibility === "clear" ? Math.max(evidence.evidence_confidence, 0.7) : evidence.evidence_confidence,
    construction_observation: visualConstructionClass,
    construction_match: constructionMatch,
    visible_condition: evidence.visible_condition,
    photo_quality: evidence.photo_quality,
    confidence: evidence.evidence_confidence,
    recommendation,
    reason: buildReason(ruleNotes, hazardFlags, evidence)
  };
  const evidenceExtraction = buildEvidenceExtraction(evidence, result);
  const underwritingDecision = buildUnderwritingDecision({
    result,
    validityGate,
    viewConsistencyGate,
    ruleFlags,
    ruleNotes,
    hazardFlags
  });
  const auditPackage = buildAuditPackage({
    declaredData,
    submittedOccupancy,
    evidence,
    result,
    validityGate,
    viewConsistencyGate,
    underwritingDecision
  });

  return {
    evidence,
    levels: {
      validity_gate: validityGate,
      view_consistency_gate: viewConsistencyGate,
      evidence_extraction: evidenceExtraction,
      underwriting_decision: underwritingDecision,
      audit_package: auditPackage
    },
    validity_gate: validityGate,
    view_consistency_gate: viewConsistencyGate,
    evidence_extraction: evidenceExtraction,
    underwriting_decision: underwritingDecision,
    audit_package: auditPackage,
    decision_table: buildDecisionTable({ declaredOccupancy, submittedOccupancy, declaredConstructionClass, evidence, result }),
    result,
    underwritingRules: {
      applied: true,
      mode: "hard_gate_evidence_extraction_rules",
      finalRecommendation: recommendation,
      flags: [...new Set(ruleFlags)]
    }
  };
}

function buildValidityGate(evidence, hazardFlags) {
  const blockingReasons = [];
  if (!evidence.building_visible) blockingReasons.push("building_not_visible");
  if (evidence.photo_quality === "poor") blockingReasons.push("poor_photo_quality");
  if (hazardFlags.includes("non_property_photo")) blockingReasons.push("non_property_photo");
  if (hazardFlags.includes("photo_unclear")) blockingReasons.push("photo_unclear");
  return {
    level: 1,
    name: "photo_validity_gate",
    status: blockingReasons.length ? "fail" : "pass",
    hard_gate: true,
    result: blockingReasons.length ? "retake_photo" : "continue",
    blocking_reasons: blockingReasons,
    evidence: {
      building_visible: evidence.building_visible,
      photo_quality: evidence.photo_quality,
      property_view: evidence.property_view,
      cannot_determine: evidence.cannot_determine
    }
  };
}

function buildViewConsistencyGate(evidence, declaredData = {}) {
  const requestedView = String(declaredData.requestedView || declaredData.photoSlot || "single_photo");
  const actualView = evidence.property_view || "unknown";
  const blockingReasons = [];
  const normalizedRequested = requestedView.toLowerCase();
  const normalizedActual = actualView.toLowerCase();

  if (normalizedRequested !== "single_photo" && normalizedRequested !== "unknown") {
    if (normalizedRequested.includes("front") && !normalizedActual.includes("front")) blockingReasons.push("front_view_required");
    if (normalizedRequested.includes("side") && !normalizedActual.includes("side")) blockingReasons.push("side_view_required");
    if (normalizedRequested.includes("material") && evidence.material_visibility === "not_visible") blockingReasons.push("material_not_visible");
    if (normalizedRequested.includes("roof") && evidence.roof_material === "unknown") blockingReasons.push("roof_not_visible");
    if (normalizedRequested.includes("wall") && evidence.wall_material === "unknown") blockingReasons.push("wall_not_visible");
  }

  return {
    level: 2,
    name: "property_view_consistency_gate",
    status: blockingReasons.length ? "fail" : "pass",
    hard_gate: true,
    result: blockingReasons.length ? "retake_photo" : "continue",
    requested_view: requestedView,
    actual_view: actualView,
    blocking_reasons: blockingReasons
  };
}

function buildEvidenceExtraction(evidence, result) {
  return {
    level: 3,
    name: "property_evidence_extraction",
    status: "complete",
    hard_gate: false,
    visual_object_type: evidence.visual_object_type || result.visual_occupancy,
    occupancy: {
      visual_occupancy: result.visual_occupancy,
      match: result.occupancy_match,
      residential_evidence: evidence.residential_evidence,
      business_evidence: evidence.business_evidence
    },
    hazard: {
      detected_business_activity: result.detected_business_activity,
      business_activity_type: result.business_activity_type,
      hazard_evidence: evidence.hazard_evidence,
      hazard_flags: result.hazard_flags
    },
    construction: {
      visual_construction_class: result.visual_construction_class,
      match: result.construction_class_match,
      evidence: result.construction_evidence,
      confidence: result.construction_confidence
    },
    condition: {
      visible_condition: result.visible_condition,
      photo_quality: result.photo_quality,
      cannot_determine: evidence.cannot_determine
    },
    confidence: result.confidence
  };
}

function buildUnderwritingDecision({ result, validityGate, viewConsistencyGate, ruleFlags, ruleNotes, hazardFlags }) {
  let finalRecommendation = result.recommendation;
  const decisionReasons = [...new Set(ruleNotes)];
  const flags = [...new Set(ruleFlags)];

  if (validityGate.status === "fail") {
    finalRecommendation = "retake_photo";
    flags.push(...validityGate.blocking_reasons);
    decisionReasons.push("foto gagal hard gate validitas");
  }
  if (viewConsistencyGate.status === "fail") {
    finalRecommendation = "retake_photo";
    flags.push(...viewConsistencyGate.blocking_reasons);
    decisionReasons.push("foto gagal hard gate view/slot");
  }

  return {
    level: 4,
    name: "property_underwriting_decision_rules",
    status: "complete",
    hard_gate: false,
    final_recommendation: finalRecommendation,
    decision: finalRecommendation,
    rule_flags: [...new Set(flags)],
    hazard_flags: hazardFlags,
    reasons: decisionReasons,
    human_review_required: ["manual_review", "reject"].includes(finalRecommendation),
    retake_required: finalRecommendation === "retake_photo"
  };
}

function buildAuditPackage({ declaredData, submittedOccupancy, evidence, result, validityGate, viewConsistencyGate, underwritingDecision }) {
  return {
    level: 5,
    name: "audit_package",
    status: "ready",
    generated_at: new Date().toISOString(),
    declared_data: {
      occupancy: declaredData.occupancy || "",
      submitted_occupancy: submittedOccupancy || "",
      construction_class: declaredData.constructionClass || "",
      requested_view: declaredData.requestedView || declaredData.photoSlot || "single_photo",
      notes: declaredData.notes || ""
    },
    gates: {
      validity: {
        status: validityGate.status,
        result: validityGate.result,
        blocking_reasons: validityGate.blocking_reasons
      },
      view_consistency: {
        status: viewConsistencyGate.status,
        result: viewConsistencyGate.result,
        blocking_reasons: viewConsistencyGate.blocking_reasons
      }
    },
    extracted_evidence: evidence,
    normalized_result: result,
    final_decision: underwritingDecision.final_recommendation,
    manual_review_required: underwritingDecision.human_review_required
  };
}

function normalizeEnum(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

function normalizeNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : fallback;
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item || "").trim()).filter(Boolean).slice(0, 12);
}

function normalizeHazardFlags(value) {
  return normalizeStringArray(value).filter((item) => PROPERTY_HAZARD_FLAGS.includes(item));
}

function normalizeMaterial(value) {
  return String(value || "unknown").trim() || "unknown";
}

function hasBusinessEvidence(evidence) {
  const text = [...evidence.business_evidence, ...evidence.hazard_evidence, evidence.notes].join(" ");
  return evidence.business_evidence.length > 0 || BUSINESS_PATTERN.test(text);
}

function inferHazardsFromEvidence(evidence) {
  const text = [...evidence.business_evidence, ...evidence.hazard_evidence, evidence.notes].join(" ");
  const hazards = [];
  if (FUEL_PATTERN.test(text)) hazards.push("fuel_sales", "flammable_stock");
  if (GAS_PATTERN.test(text)) hazards.push("gas_cylinder_visible", "flammable_stock");
  if (WORKSHOP_PATTERN.test(text)) hazards.push("workshop_activity");
  if (/warung|toko|etalase|rak|dagangan|sembako|retail|shop|store/i.test(text)) hazards.push("retail_activity");
  if (/gudang|stok|warehouse/i.test(text)) hazards.push("warehouse_stock");
  return hazards;
}

function inferBusinessOccupancy(evidence) {
  const visualType = evidence.visual_object_type;
  const visualText = visualType.toLowerCase();
  if (/rumah\s*kos|kost|boarding/.test(visualText)) return "Rumah kos";
  if (/rumah\s*tinggal/.test(visualText)) return visualText.includes("mixed") || visualText.includes("komersial") ? "Rumah tinggal mixed-use" : "Rumah tinggal";
  if (/school|sekolah|paud|tk|kindergarten/.test(visualText)) return "Sekolah";
  if (/spbu|fuel station|stasiun pengisian/.test(visualText)) return "SPBU";
  if (/bengkel|workshop|repair/.test(visualText)) return "Bengkel";
  if (/rumah makan|restoran|restaurant|warteg/.test(visualText)) return "Rumah makan";
  if (/ruko|shophouse|toko|komersial|commercial/.test(visualText)) return "Ruko";
  if (/masjid|gereja|church|mosque|ibadah/.test(visualText)) return "Tempat ibadah";
  if (/kantor|office|laboratorium|lab|instansi/.test(visualText)) return "Kantor";

  const businessText = [...evidence.business_evidence, evidence.notes].join(" ");
  const hazardText = evidence.hazard_evidence.join(" ");
  const text = `${businessText} ${hazardText}`;
  if (/school|sekolah|paud|tk|kindergarten/.test(businessText)) return "Sekolah";
  if (/spbu|fuel station|stasiun pengisian/i.test(businessText)) return "SPBU";
  if (FUEL_PATTERN.test(text)) return "Penjualan bensin";
  if (/masjid|gereja|ibadah|church|mosque/i.test(businessText)) return "Tempat ibadah";
  if (/kantor|office|uptd|instansi|laboratorium|lab/i.test(businessText)) return "Kantor";
  if (/rumah makan|restoran|restaurant|warteg|cafe|kafe/i.test(businessText)) return "Rumah makan";
  if (WORKSHOP_PATTERN.test(businessText)) return "Bengkel";
  if (/ruko/i.test(businessText)) return "Ruko";
  if (/warung|toko|etalase|rak|dagangan|sembako|retail|shop|store/i.test(businessText)) return "Toko/Warung";
  return "Bangunan usaha/komersial";
}

function compareOccupancyFromEvidence(declaredOccupancy, visualOccupancy, hazards) {
  const declared = String(declaredOccupancy || "").toLowerCase();
  const visual = String(visualOccupancy || "").toLowerCase();
  if (!declared || declared === "unknown") return "unknown";
  if (/bengkel/.test(declared)) return /bengkel/.test(visual) ? "match" : "mismatch";
  if (/spbu/.test(declared)) return /spbu|bensin|fuel/.test(visual) || hazards.has("fuel_sales") ? "match" : "mismatch";
  if (/ruko/.test(declared)) return /ruko|toko|warung|komersial|retail/.test(visual) ? "match" : "partial";
  if (/rumah makan|restoran|restaurant/.test(declared)) return /rumah makan|restoran|restaurant|warteg|toko|warung/.test(visual) ? "match" : "mismatch";
  if (/sekolah|paud|tk/.test(declared)) return /sekolah|paud|tk/.test(visual) ? "match" : "mismatch";
  if (/masjid|gereja|ibadah|tempat ibadah/.test(declared)) return /masjid|gereja|ibadah|tempat ibadah/.test(visual) ? "match" : "mismatch";
  if (/toko/.test(declared)) {
    if (/toko|warung|ruko|retail/.test(visual)) return "match";
    if (/bengkel|fuel|bensin|spbu|gudang|warehouse/.test(visual) || hazards.has("workshop_activity") || hazards.has("fuel_sales")) return "partial";
  }
  if (/kantor/.test(declared)) {
    if (/kantor|office|laboratorium|lab/.test(visual)) return "match";
    if (/sekolah|masjid|gereja|ibadah/.test(visual)) return "partial";
    return "partial";
  }
  if (/rumah|tinggal|kos|apartemen|kondominium/.test(declared)) {
    return "partial";
  }
  return "unknown";
}

function describeBusiness(evidence) {
  return inferBusinessOccupancy(evidence);
}

function constructionEvidenceText(evidence) {
  return [
    `dinding=${evidence.wall_material}`,
    `atap=${evidence.roof_material}`,
    `lantai=${evidence.floor_material}`,
    `struktur=${evidence.structural_material}`,
    `visibilitas=${evidence.material_visibility}`
  ].join("; ");
}

function strongerRecommendation(current, next) {
  const rank = { pass: 0, manual_review: 1, retake_photo: 2, reject: 3 };
  return (rank[next] ?? 1) > (rank[current] ?? 1) ? next : current;
}

function buildReason(ruleNotes, hazardFlags, evidence) {
  const pieces = [];
  if (ruleNotes.length) pieces.push([...new Set(ruleNotes)].join("; "));
  if (hazardFlags.length) pieces.push(`hazard visual: ${hazardFlags.join(", ")}`);
  if (evidence.cannot_determine.length) pieces.push(`tidak bisa ditentukan: ${evidence.cannot_determine.join(", ")}`);
  return pieces.length ? pieces.join(". ") : "Bukti visual sesuai input dan tidak ada red flag utama.";
}

function buildDecisionTable({ declaredOccupancy, submittedOccupancy, declaredConstructionClass, evidence, result }) {
  return [
    {
      object: "Okupasi",
      input: submittedOccupancy && submittedOccupancy !== declaredOccupancy ? `${submittedOccupancy} (${declaredOccupancy})` : declaredOccupancy || "-",
      vision: result.visual_occupancy,
      evidence: evidence.business_evidence.length ? evidence.business_evidence.join("; ") : evidence.residential_evidence.join("; ") || "tidak cukup bukti",
      result: result.occupancy_match
    },
    {
      object: "Hazard/Usaha",
      input: "Tidak dideklarasikan",
      vision: result.detected_business_activity ? result.business_activity_type : "Tidak terlihat",
      evidence: evidence.hazard_evidence.concat(evidence.business_evidence).join("; ") || "-",
      result: result.hazard_flags.length ? "manual_review" : "match"
    },
    {
      object: "Konstruksi",
      input: declaredConstructionClass || "-",
      vision: result.visual_construction_class,
      evidence: result.construction_evidence,
      result: result.construction_class_match
    },
    {
      object: "Kualitas Foto",
      input: "-",
      vision: evidence.photo_quality,
      evidence: evidence.cannot_determine.join("; ") || "cukup untuk screening",
      result: evidence.photo_quality === "poor" ? "retake_photo" : evidence.cannot_determine.length ? "unknown" : "match"
    }
  ];
}
