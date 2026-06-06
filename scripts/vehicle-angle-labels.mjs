export const VEHICLE_ANGLE_LABELS = Object.freeze(["front", "rear", "side"]);
export const DEFAULT_FRONT_REAR_WIDTH_DEGREES = 59;
export const DEFAULT_SIDE_CLASS_EXTRA_WIDTH_DEGREES = 15;
export const CANONICAL_VEHICLE_ANGLES = Object.freeze([
  { angle: 0, label: "front" },
  { angle: 90, label: "side" },
  { angle: 180, label: "rear" },
  { angle: 270, label: "side" }
]);

export function normalizeAngleDegrees(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const normalized = ((number % 360) + 360) % 360;
  return Object.is(normalized, -0) ? 0 : normalized;
}

export function circularDistanceDegrees(left, right) {
  const a = normalizeAngleDegrees(left);
  const b = normalizeAngleDegrees(right);
  if (a === null || b === null) return null;
  const raw = Math.abs(a - b);
  return Math.min(raw, 360 - raw);
}

export function labelVehicleAngle(angleDegrees, options = {}) {
  const angle = normalizeAngleDegrees(angleDegrees);
  if (angle === null) return "invalid";

  const frontRearWidthDegrees = normalizeFrontRearWidth(options.frontRearWidthDegrees);
  const sideClassExtraWidthDegrees = normalizeSideClassExtraWidth(options.sideClassExtraWidthDegrees);
  const modelAngleClass = normalizeModelAngleClass(options.modelAngleClass);

  if (
    (modelAngleClass === "left" || modelAngleClass === "right") &&
    isNearSideAngle(angle, frontRearWidthDegrees + sideClassExtraWidthDegrees)
  ) {
    return "side";
  }

  const frontDistance = circularDistanceDegrees(angle, 0);
  if (frontDistance <= frontRearWidthDegrees) return "front";

  const rearDistance = circularDistanceDegrees(angle, 180);
  if (rearDistance <= frontRearWidthDegrees) return "rear";

  return "side";
}

export function summarizeVehicleAngle(angleDegrees, options = {}) {
  const angle = normalizeAngleDegrees(angleDegrees);
  if (angle === null) {
    return {
      angle_degrees: null,
      proposed_label: "invalid",
      nearest_canonical_angle: null,
      nearest_canonical_distance: null,
      label_status: "needs_review"
    };
  }

  const nearest = nearestCanonicalAngle(angle);
  return {
    angle_degrees: round2(angle),
    proposed_label: labelVehicleAngle(angle, options),
    nearest_canonical_angle: nearest.angle,
    nearest_canonical_distance: round2(nearest.distance),
    label_status: "needs_review"
  };
}

function nearestCanonicalAngle(angle) {
  return CANONICAL_VEHICLE_ANGLES
    .map((candidate) => ({
      ...candidate,
      distance: circularDistanceDegrees(angle, candidate.angle)
    }))
    .sort((left, right) => left.distance - right.distance)[0];
}

function normalizeFrontRearWidth(value) {
  const number = Number(value ?? DEFAULT_FRONT_REAR_WIDTH_DEGREES);
  if (!Number.isFinite(number) || number <= 0 || number >= 90) {
    return DEFAULT_FRONT_REAR_WIDTH_DEGREES;
  }
  return number;
}

function normalizeSideClassExtraWidth(value) {
  const number = Number(value ?? DEFAULT_SIDE_CLASS_EXTRA_WIDTH_DEGREES);
  if (!Number.isFinite(number) || number < 0 || number >= 90) {
    return DEFAULT_SIDE_CLASS_EXTRA_WIDTH_DEGREES;
  }
  return number;
}

function normalizeModelAngleClass(value) {
  return String(value || "").trim().toLowerCase();
}

function isNearSideAngle(angle, width) {
  return (
    circularDistanceDegrees(angle, 90) <= width ||
    circularDistanceDegrees(angle, 270) <= width
  );
}

function round2(value) {
  return Math.round(Number(value) * 100) / 100;
}
