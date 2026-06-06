export const VEHICLE_DAMAGE_PROMPT_VERSION = "vehicle-damage-v6-damage-screening-mode";

export const VEHICLE_DAMAGE_TYPES = [
  "scratch",
  "dent",
  "crack",
  "broken",
  "missing_part",
  "rust",
  "repaint",
  "flood_trace",
  "unknown"
];

export const VEHICLE_PARTS = [
  "front_bumper",
  "rear_bumper",
  "hood",
  "trunk",
  "front_grille",
  "front_left_fender",
  "front_right_fender",
  "rear_left_fender",
  "rear_right_fender",
  "left_front_door",
  "left_rear_door",
  "right_front_door",
  "right_rear_door",
  "left_side_panel",
  "right_side_panel",
  "side_skirt_left",
  "side_skirt_right",
  "headlight_left",
  "headlight_right",
  "tail_light_left",
  "tail_light_right",
  "windshield",
  "rear_glass",
  "side_mirror_left",
  "side_mirror_right",
  "wheel",
  "dashboard",
  "odometer",
  "vin",
  "license_plate",
  "unknown"
];

const SLOT_VIEW_MAP = {
  frontView: "front",
  backView: "rear",
  rearView: "rear",
  rightView: "right_side",
  leftView: "left_side",
  dashboardView: "interior_dashboard",
  stnkView: "document",
  vinView: "vin",
  frontAngle: "front_angle",
  sideFull: "side",
  sideDamageCrop: "side",
  speedometer: "speedometer"
};

const SEVERITY_RANK = {
  none: 0,
  minor: 1,
  moderate: 2,
  severe: 3,
  unknown: 2
};

const DECISION_RANK = {
  accept: 0,
  accept_with_note: 1,
  manual_survey: 2,
  retake_photo: 3,
  reject: 4
};

export function requiredViewForSlot(slot = "") {
  const rawNormalized = String(slot || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const normalized = normalizeView(slot);
  const aliases = {
    front_view: "front",
    front: "front",
    back_view: "rear",
    rear_view: "rear",
    rear: "rear",
    left_view: "left_side",
    left_side: "left_side",
    right_view: "right_side",
    right_side: "right_side",
    front_angle: "front_angle",
    side_full: "side",
    side: "side"
  };
  return SLOT_VIEW_MAP[slot] || aliases[rawNormalized] || aliases[normalized] || normalized || "unknown";
}

export function normalizeVehicleEvidence(aiOutput = {}, declaredData = {}) {
  const source = aiOutput.evidence && typeof aiOutput.evidence === "object" ? aiOutput.evidence : aiOutput;
  const slot = String(declaredData.slot || source.slot || "unknown");
  return {
    slot,
    required_view: normalizeView(declaredData.requiredView || source.required_view || requiredViewForSlot(slot)),
    detected_view: normalizeView(source.detected_view || source.view || "unknown"),
    vehicle_visible: Boolean(source.vehicle_visible),
    vehicle_type: normalizeText(source.vehicle_type || "unknown"),
    plate_visible: Boolean(source.plate_visible),
    plate_ocr: normalizePlateOcr(source.plate_ocr || source.plateOcr || source.license_plate_ocr),
    odometer_visible: Boolean(source.odometer_visible),
    vin_visible: Boolean(source.vin_visible),
    screenshot_suspected: Boolean(source.screenshot_suspected),
    quality: normalizeQuality(source.quality || source.photo_quality),
    quality_issues: normalizeStringArray(source.quality_issues),
    detected_parts: normalizeStringArray(source.detected_parts).map(normalizePart),
    panel_inspection: normalizePanelInspections(source.panel_inspection),
    damages: normalizeDamages(source.damages),
    cannot_determine: normalizeStringArray(source.cannot_determine),
    evidence_confidence: normalizeNumber(source.evidence_confidence ?? source.confidence, 0),
    notes: normalizeText(source.notes || source.reason || "")
  };
}

export function applyVehicleDamageRules(aiOutput = {}, declaredData = {}) {
  const evidence = normalizeVehicleEvidence(aiOutput, declaredData);
  const validityReasons = [];
  const blockingReasons = [];
  const ruleFlags = [];
  const viewFailures = [];

  if (!evidence.vehicle_visible) validityReasons.push("kendaraan tidak terlihat jelas");
  if (evidence.quality === "poor") validityReasons.push("kualitas foto buruk");
  if (evidence.screenshot_suspected) validityReasons.push("foto terindikasi screenshot/foto layar");
  if (evidence.required_view !== "unknown" && evidence.detected_view === "unknown" && requiresConfirmedView(evidence.required_view)) {
    viewFailures.push(`angle foto tidak dapat dipastikan untuk slot ${evidence.required_view}`);
  } else if (evidence.required_view !== "unknown" && evidence.detected_view !== "unknown" && !isCompatibleView(evidence.required_view, evidence.detected_view, declaredData)) {
    viewFailures.push(`slot meminta ${evidence.required_view}, tetapi foto terbaca ${evidence.detected_view}`);
  }
  if (requiresPlate(evidence.required_view) && !evidence.plate_visible) viewFailures.push("plat nomor tidak terlihat pada slot yang wajib");
  if (requiresOdometer(evidence.required_view) && !evidence.odometer_visible) viewFailures.push("odometer/speedometer tidak terlihat");
  if (requiresVin(evidence.required_view) && !evidence.vin_visible) viewFailures.push("nomor rangka/VIN tidak terlihat");

  const plateValidation = validatePlateNumber(evidence, declaredData);
  if (plateValidation.status === "partial_match") ruleFlags.push("plate_partial_match_review");

  blockingReasons.push(...validityReasons);
  if (plateValidation.status === "fail") blockingReasons.push(plateValidation.reason);
  blockingReasons.push(...viewFailures);

  const validityStatus = validityReasons.length ? "fail" : "pass";
  const viewStatus = viewFailures.length ? "fail" : "pass";
  if (blockingReasons.length) ruleFlags.push("retake_required");
  if (declaredData.allowSideSwap && isSideSwap(evidence.required_view, evidence.detected_view)) {
    ruleFlags.push("side_orientation_warning");
  }
  if (declaredData.damageScreeningOnly && isExteriorView(evidence.required_view) && isExteriorView(evidence.detected_view) && evidence.required_view !== evidence.detected_view) {
    ruleFlags.push("exterior_view_warning");
  }

  const panelDamages = evidence.panel_inspection
    .filter((panel) => panel.status === "damaged" || panel.status === "suspected")
    .map((panel) => ({
      part: panel.part,
      type: panel.damage_type,
      severity: panel.severity,
      confidence: panel.confidence,
      evidence: panel.evidence,
      box: null,
      mask: null
    }));
  const normalizedDamages = [...evidence.damages, ...panelDamages].map((damage) => {
    const enriched = {
      ...damage,
      part: inferDamagePart(damage),
      severity: inferDamageSeverity(damage)
    };
    return enriched;
  });
  const actionableDamages = normalizedDamages.filter(isActionableDamage);
  const ignoredDamages = normalizedDamages.filter((damage) => !isActionableDamage(damage));
  const highestSeverity = highestDamageSeverity(actionableDamages);
  const damageStatus = actionableDamages.length
    ? highestSeverity === "severe"
      ? "severe_damage"
      : highestSeverity === "moderate"
        ? "moderate_damage"
        : "minor_damage"
    : "clean";

  let decisionResult = "accept";
  let blocking = false;
  const decisionReasons = [];

  if (blockingReasons.length) {
    decisionResult = "retake_photo";
    blocking = true;
    decisionReasons.push(...blockingReasons);
  } else if (plateValidation.status === "partial_match") {
    decisionResult = "manual_survey";
    decisionReasons.push(plateValidation.reason || "nomor polisi hanya terbaca sebagian dan perlu review manual");
  } else if (damageStatus === "severe_damage") {
    decisionResult = "manual_survey";
    decisionReasons.push("terlihat kerusakan berat atau part penting rusak");
  } else if (damageStatus === "moderate_damage") {
    decisionResult = "manual_survey";
    decisionReasons.push("terlihat kerusakan sedang yang perlu survey/manual review");
  } else if (damageStatus === "minor_damage") {
    decisionResult = "accept_with_note";
    decisionReasons.push("terlihat kerusakan minor yang perlu dicatat sebagai existing damage");
  } else if (damageStatus === "unknown") {
    decisionResult = "manual_survey";
    decisionReasons.push("kondisi damage tidak cukup jelas dari foto");
  } else {
    decisionReasons.push("foto valid dan tidak terlihat damage material");
  }

  if (evidence.evidence_confidence > 0 && evidence.evidence_confidence < 0.55 && decisionResult === "accept" && ignoredDamages.length === 0) {
    decisionResult = "manual_survey";
    decisionReasons.push("confidence evidence rendah");
  }

  return {
    evidence: {
      ...evidence,
      damages: actionableDamages,
      ignored_damages: ignoredDamages
    },
    photo_validity: {
      status: validityStatus,
      quality: evidence.quality,
      vehicle_visible: evidence.vehicle_visible,
      screenshot_suspected: evidence.screenshot_suspected,
      retake_reasons: validityReasons
    },
    view_validation: {
      status: viewStatus,
      required_view: evidence.required_view,
      detected_view: evidence.detected_view,
      plate_visible: evidence.plate_visible,
      odometer_visible: evidence.odometer_visible,
      vin_visible: evidence.vin_visible,
      retake_reasons: viewFailures
    },
    plate_validation: plateValidation,
    damage_assessment: {
      status: damageStatus,
      highest_severity: highestSeverity,
      damages: actionableDamages,
      ignored_damages: ignoredDamages
    },
    decision: {
      result: decisionResult,
      blocking,
      reason: decisionReasons.join("; ")
    },
    decision_table: buildDecisionTable(evidence, actionableDamages, {
      validityStatus,
      viewStatus,
      damageStatus,
      highestSeverity,
      decisionResult
    }, plateValidation),
    underwritingRules: {
      applied: true,
      mode: "vehicle_damage_evidence_plus_rules",
      finalRecommendation: decisionResult,
      flags: [...new Set(ruleFlags)]
    }
  };
}

export function aggregateVehiclePhotoResults(photoResults = []) {
  const results = photoResults.filter(Boolean);
  const blockingSlots = results.filter((item) => item.decision?.blocking).map((item) => item.evidence?.slot || "unknown");
  const decisions = results.map((item) => item.decision?.result || "manual_survey");
  const finalDecision = decisions.reduce((current, next) => strongerDecision(current, next), "accept");
  const damages = results.flatMap((item) => item.damage_assessment?.damages || []);
  return {
    vehicle_result: blockingSlots.length ? "retake_photo" : finalDecision,
    blocking_slots: blockingSlots,
    valid_slots: results.filter((item) => !item.decision?.blocking).map((item) => item.evidence?.slot || "unknown"),
    damage_summary: {
      highest_severity: highestDamageSeverity(damages),
      damaged_parts: [...new Set(damages.map((damage) => damage.part).filter((part) => part && part !== "unknown"))],
      damage_count: damages.length
    },
    next_action: blockingSlots.length
      ? "retake_blocking_photos"
      : finalDecision === "manual_survey"
        ? "review_by_surveyor"
        : finalDecision === "accept_with_note"
          ? "accept_with_existing_damage_note"
          : "continue_issuance"
  };
}

function normalizeView(value = "") {
  const text = String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const map = {
    front: "front",
    depan: "front",
    rear: "rear",
    back: "rear",
    belakang: "rear",
    right: "right_side",
    right_side: "right_side",
    kanan: "right_side",
    left: "left_side",
    left_side: "left_side",
    kiri: "left_side",
    front_angle: "front_angle",
    depan_samping: "front_angle",
    side: "side",
    side_full: "side",
    samping: "side",
    interior: "interior_dashboard",
    dashboard: "interior_dashboard",
    interior_dashboard: "interior_dashboard",
    odometer: "speedometer",
    speedometer: "speedometer",
    vin: "vin",
    rangka: "vin",
    document: "document",
    stnk: "document"
  };
  return map[text] || "unknown";
}

function normalizeQuality(value = "") {
  const text = String(value || "").toLowerCase();
  if (["good", "acceptable", "poor"].includes(text)) return text;
  if (/baik|jelas/.test(text)) return "good";
  if (/cukup|sedang/.test(text)) return "acceptable";
  if (/buruk|blur|gelap|poor/.test(text)) return "poor";
  return "poor";
}

function normalizeText(value) {
  return String(value || "").trim();
}

function normalizePlateOcr(value = {}) {
  const source = value && typeof value === "object" ? value : {};
  const text = normalizeText(source.text || source.raw_text || "");
  const normalized = normalizePlateNumber(source.normalized || text);
  return {
    text,
    normalized,
    confidence: normalizeNumber(source.confidence, 0),
    status: source.status || (normalized ? "read" : "unknown"),
    candidates: Array.isArray(source.candidates)
      ? source.candidates.map(normalizePlateNumber).filter(Boolean).slice(0, 8)
      : normalized
        ? [normalized]
        : [],
    evidence: normalizeText(source.evidence || "")
  };
}

function normalizePlateNumber(value = "") {
  return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function normalizePlateForOcrCompare(value = "") {
  const normalized = normalizePlateNumber(value);
  const match = normalized.match(/^([A-Z]{1,2})([0-9]{1,4})([A-Z0-9]{0,3})$/);
  if (!match) return normalized;
  const [, prefix, digits, suffix] = match;
  const suffixCanonical = suffix
    .replace(/0/g, "O")
    .replace(/1/g, "I")
    .replace(/5/g, "S")
    .replace(/8/g, "B");
  return `${prefix}${digits}${suffixCanonical}`;
}

function normalizeNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : fallback;
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => normalizeText(item)).filter(Boolean).slice(0, 20);
}

function normalizePart(value = "") {
  const text = String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return VEHICLE_PARTS.includes(text) ? text : "unknown";
}

function normalizeDamageType(value = "") {
  const text = String(value || "").toLowerCase();
  if (/scratch|lecet|gores/.test(text)) return "scratch";
  if (/dent|penyok|bonyok/.test(text)) return "dent";
  if (/crack|retak/.test(text)) return "crack";
  if (/broken|pecah|patah/.test(text)) return "broken";
  if (/missing|hilang/.test(text)) return "missing_part";
  if (/rust|karat|korosi/.test(text)) return "rust";
  if (/repaint|cat|belang/.test(text)) return "repaint";
  if (/flood|banjir/.test(text)) return "flood_trace";
  return VEHICLE_DAMAGE_TYPES.includes(text) ? text : "unknown";
}

function normalizeDamages(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => ({
    part: normalizePart(item?.part),
    type: normalizeDamageType(item?.type || item?.damage_type),
    severity: normalizeSeverity(item?.severity),
    confidence: normalizeNumber(item?.confidence, 0),
    evidence: normalizeText(item?.evidence || item?.description),
    box: normalizeBox(item?.box || item?.bbox),
    mask: item?.mask || null,
    source: normalizeText(item?.source || "")
  })).filter((item) => item.type !== "unknown" || item.evidence || item.part !== "unknown").slice(0, 30);
}

function normalizePanelInspections(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => ({
    part: normalizePart(item?.part),
    status: normalizePanelStatus(item?.status),
    damage_type: normalizeDamageType(item?.damage_type || item?.type),
    severity: normalizeSeverity(item?.severity),
    confidence: normalizeNumber(item?.confidence, 0),
    evidence: normalizeText(item?.evidence || item?.description)
  })).filter((item) => item.part !== "unknown").slice(0, 30);
}

function normalizePanelStatus(value = "") {
  const text = String(value || "").toLowerCase();
  if (/damaged|rusak|baret|lecet|gores|penyok|retak|pecah/.test(text)) return "damaged";
  if (/suspect|samar|ragu|possible|kemungkinan/.test(text)) return "suspected";
  if (/blocked|tertutup|occluded|tidak.*terlihat/.test(text)) return "not_visible";
  if (/clean|bersih|tidak.*damage|tidak.*rusak/.test(text)) return "clean";
  return "unknown";
}

function normalizeSeverity(value = "") {
  const text = String(value || "").toLowerCase();
  if (["none", "minor", "moderate", "severe", "unknown"].includes(text)) return text;
  if (/ringan|kecil|minor/.test(text)) return "minor";
  if (/sedang|moderate/.test(text)) return "moderate";
  if (/berat|parah|severe/.test(text)) return "severe";
  return "unknown";
}

function normalizeBox(value) {
  if (!Array.isArray(value) || value.length !== 4) return null;
  const numbers = value.map(Number);
  return numbers.every(Number.isFinite) ? numbers : null;
}

function isCompatibleView(required, detected, options = {}) {
  if (required === detected) return true;
  if (options.allowSideSwap && isSideSwap(required, detected)) return true;
  if (options.damageScreeningOnly && isExteriorView(required) && isExteriorView(detected)) return true;
  if (required === "front" && detected === "front_angle") return true;
  if (required === "front_angle" && ["front", "left_side", "right_side"].includes(detected)) return true;
  if (required === "side" && ["left_side", "right_side"].includes(detected)) return true;
  if (required === "speedometer" && detected === "interior_dashboard") return true;
  return false;
}

function isSideSwap(required, detected) {
  return ["left_side", "right_side"].includes(required) && ["left_side", "right_side"].includes(detected);
}

function isExteriorView(view) {
  return ["front", "rear", "left_side", "right_side", "front_angle", "side"].includes(view);
}

function requiresPlate(view) {
  return ["front", "rear", "front_angle"].includes(view);
}

function requiresOdometer(view) {
  return ["speedometer", "interior_dashboard"].includes(view);
}

function requiresVin(view) {
  return view === "vin";
}

function requiresConfirmedView(view) {
  return ["front", "rear", "left_side", "right_side", "front_angle", "side", "interior_dashboard", "speedometer", "vin"].includes(view);
}

function validatePlateNumber(evidence, declaredData = {}) {
  const expected = normalizePlateNumber(declaredData.plateNumber || declaredData.licensePlate || "");
  const actual = normalizePlateNumber(evidence.plate_ocr?.normalized || evidence.plate_ocr?.text || "");
  const candidates = Array.isArray(evidence.plate_ocr?.candidates)
    ? evidence.plate_ocr.candidates.map(normalizePlateNumber).filter(Boolean)
    : [];
  const expectedOcrComparable = normalizePlateForOcrCompare(expected);
  const actualOcrComparable = normalizePlateForOcrCompare(actual);
  const comparableCandidates = candidates.map(normalizePlateForOcrCompare);
  const required = requiresPlate(evidence.required_view);
  if (!required) {
    return { status: "not_required", input: expected, vision: actual, confidence: evidence.plate_ocr?.confidence || 0, reason: "plat nomor tidak wajib pada slot ini" };
  }
  if (!expected) {
    return { status: "unknown", input: "", vision: actual, confidence: evidence.plate_ocr?.confidence || 0, reason: "nomor polisi input belum diisi" };
  }
  if (!actual) {
    return { status: "fail", input: expected, vision: "", confidence: evidence.plate_ocr?.confidence || 0, reason: `plat nomor input ${expected} tidak terbaca dari foto` };
  }
  if (candidates.includes(expected)) {
    return { status: "pass", input: expected, vision: actual, confidence: evidence.plate_ocr?.confidence || 0, reason: "nomor polisi cocok dengan salah satu kandidat OCR foto" };
  }
  if (actualOcrComparable === expectedOcrComparable || comparableCandidates.includes(expectedOcrComparable)) {
    return { status: "pass", input: expected, vision: actual, confidence: evidence.plate_ocr?.confidence || 0, reason: "nomor polisi cocok setelah normalisasi karakter OCR mirip (0/O, 1/I, 5/S)" };
  }
  if (isPlatePartialMatch(expected, actual)) {
    const missingRegionPrefix = expected.length > actual.length && expected.endsWith(actual);
    return {
      status: "partial_match",
      input: expected,
      vision: actual,
      confidence: evidence.plate_ocr?.confidence || 0,
      missing_region_prefix: missingRegionPrefix,
      reason: missingRegionPrefix
        ? `angka/suffix nomor polisi cocok, tetapi OCR kehilangan prefix wilayah (${actual})`
        : `angka/suffix nomor polisi cocok, tetapi OCR hanya membaca sebagian plat (${actual})`
    };
  }
  if (actual !== expected) {
    return { status: "fail", input: expected, vision: actual, confidence: evidence.plate_ocr?.confidence || 0, reason: `plat nomor input ${expected} tidak sama dengan hasil OCR ${actual}` };
  }
  return { status: "pass", input: expected, vision: actual, confidence: evidence.plate_ocr?.confidence || 0, reason: "nomor polisi cocok dengan foto" };
}

function isPlatePartialMatch(expected, actual) {
  if (!expected || !actual || expected === actual) return false;
  if (expected.endsWith(actual) && actual.length >= 5 && /\d{2,}/.test(actual)) return true;
  if (actual.endsWith(expected) && expected.length >= 5 && /\d{2,}/.test(expected)) return true;
  const expectedPrefixDigits = expected.match(/^[A-Z]{1,2}[0-9]{1,4}/)?.[0] || "";
  const actualPrefixDigits = actual.match(/^[A-Z]{1,2}[0-9]{1,4}/)?.[0] || "";
  if (expectedPrefixDigits && actualPrefixDigits && expectedPrefixDigits === actualPrefixDigits) return true;
  const expectedCore = expected.match(/[0-9]{1,4}[A-Z]{1,3}$/)?.[0] || "";
  const actualCore = actual.match(/[0-9]{1,4}[A-Z]{1,3}$/)?.[0] || "";
  return Boolean(expectedCore && actualCore && expectedCore === actualCore);
}

function inferDamageSeverity(damage) {
  if (damage.type === "scratch" && /besar|large|parah|dalam|deep/i.test(damage.evidence)) return "moderate";
  if (damage.severity !== "unknown") return damage.severity;
  if (["broken", "missing_part", "flood_trace"].includes(damage.type)) return "severe";
  if (["crack", "dent"].includes(damage.type)) {
    if (/besar|large|parah|dalam|deep/i.test(damage.evidence)) return "severe";
    return "moderate";
  }
  if (["scratch", "rust", "repaint"].includes(damage.type)) return "minor";
  return "unknown";
}

function inferDamagePart(damage) {
  if (damage.part && damage.part !== "unknown") return damage.part;
  const evidence = String(damage.evidence || "").toLowerCase();
  if (/pintu.*kiri.*belakang|left.*rear.*door|rear.*left.*door/.test(evidence)) return "left_rear_door";
  if (/pintu.*kiri.*depan|left.*front.*door|front.*left.*door/.test(evidence)) return "left_front_door";
  if (/pintu.*kanan.*belakang|right.*rear.*door|rear.*right.*door/.test(evidence)) return "right_rear_door";
  if (/pintu.*kanan.*depan|right.*front.*door|front.*right.*door/.test(evidence)) return "right_front_door";
  if (/pintu.*sisi kiri|left.*door/.test(evidence)) return "left_side_panel";
  if (/pintu.*sisi kanan|right.*door/.test(evidence)) return "right_side_panel";
  if (/side skirt.*kiri|rocker.*kiri|bawah.*pintu.*kiri|left.*side skirt|left.*rocker/.test(evidence)) return "side_skirt_left";
  if (/side skirt.*kanan|rocker.*kanan|bawah.*pintu.*kanan|right.*side skirt|right.*rocker/.test(evidence)) return "side_skirt_right";
  if (/panel belakang.*kiri|left.*rear.*panel|rear.*left.*fender/.test(evidence)) return "rear_left_fender";
  if (/panel belakang.*kanan|right.*rear.*panel|rear.*right.*fender/.test(evidence)) return "rear_right_fender";
  return "unknown";
}

function isActionableDamage(damage) {
  const confidence = Number(damage.confidence || 0);
  if (damage.type === "unknown" || damage.severity === "unknown") return false;
  if (damage.source === "yolo_damage_screening" && damage.severity === "severe") {
    if (/glass shatter|kaca|windshield/i.test(damage.evidence || "")) return confidence >= 0.86;
    return confidence >= 0.82;
  }
  if (damage.severity === "severe") return confidence >= 0.45;
  if (damage.severity === "moderate") return confidence >= 0.55;
  if (damage.severity === "minor") {
    if (damage.type === "scratch" && /panjang|memanjang|long|besar|large|dalam|deep/i.test(damage.evidence)) {
      return confidence >= 0.5;
    }
    const threshold = damage.part === "unknown" ? 0.85 : 0.7;
    return confidence >= threshold;
  }
  return false;
}

function highestDamageSeverity(damages) {
  return damages.reduce((highest, damage) => {
    const severity = damage.severity || "unknown";
    return (SEVERITY_RANK[severity] ?? 2) > (SEVERITY_RANK[highest] ?? 0) ? severity : highest;
  }, damages.length ? "minor" : "none");
}

function strongerDecision(current, next) {
  return (DECISION_RANK[next] ?? 2) > (DECISION_RANK[current] ?? 0) ? next : current;
}

function buildDecisionTable(evidence, damages, summary, plateValidation = { status: "unknown", input: "", vision: "" }) {
  return [
    {
      object: "Validitas Foto",
      input: evidence.slot,
      vision: evidence.quality,
      evidence: evidence.quality_issues.join("; ") || (evidence.vehicle_visible ? "kendaraan terlihat" : "kendaraan tidak terlihat"),
      result: summary.validityStatus
    },
    {
      object: "View/Angle",
      input: evidence.required_view,
      vision: evidence.detected_view,
      evidence: [
        evidence.plate_visible ? "plat terlihat" : "plat tidak terlihat",
        evidence.odometer_visible ? "odometer terlihat" : "",
        evidence.vin_visible ? "VIN terlihat" : ""
      ].filter(Boolean).join("; ") || "-",
      result: summary.viewStatus
    },
    {
      object: "Nomor Polisi",
      input: plateValidation.input || "-",
      vision: plateValidation.vision || evidence.plate_ocr?.normalized || "-",
      evidence: plateValidation.reason || evidence.plate_ocr?.evidence || "-",
      result: plateValidation.status
    },
    {
      object: "Damage",
      input: "existing damage screening",
      vision: summary.highestSeverity,
      evidence: damages.length
        ? damages.map((damage) => `${damage.part}: ${damage.type} ${damage.severity}`).join("; ")
        : evidence.cannot_determine.join("; ") || "tidak terlihat damage material",
      result: summary.damageStatus
    },
    {
      object: "Keputusan",
      input: "-",
      vision: summary.decisionResult,
      evidence: evidence.notes || "-",
      result: summary.decisionResult
    }
  ];
}
