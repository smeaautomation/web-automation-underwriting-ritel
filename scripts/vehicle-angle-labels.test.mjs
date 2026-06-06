import assert from "node:assert/strict";
import test from "node:test";
import {
  circularDistanceDegrees,
  DEFAULT_FRONT_REAR_WIDTH_DEGREES,
  labelVehicleAngle,
  normalizeAngleDegrees,
  summarizeVehicleAngle
} from "./vehicle-angle-labels.mjs";

test("normalizeAngleDegrees wraps model output to 0-360", () => {
  assert.equal(normalizeAngleDegrees(0), 0);
  assert.equal(normalizeAngleDegrees(360), 0);
  assert.equal(normalizeAngleDegrees(721.25), 1.25);
  assert.equal(normalizeAngleDegrees(-45), 315);
  assert.equal(normalizeAngleDegrees("not-a-number"), null);
});

test("circularDistanceDegrees uses the shortest angular distance", () => {
  assert.equal(circularDistanceDegrees(350, 10), 20);
  assert.equal(circularDistanceDegrees(10, 350), 20);
  assert.equal(circularDistanceDegrees(90, 270), 180);
});

test("labelVehicleAngle collapses CFV front and front-angle to front", () => {
  assert.equal(DEFAULT_FRONT_REAR_WIDTH_DEGREES, 59);
  for (const angle of [0, 18, 45, 59, 315, 342, 359.9]) {
    assert.equal(labelVehicleAngle(angle), "front", String(angle));
  }
});

test("labelVehicleAngle collapses CFV rear and rear-angle to rear", () => {
  for (const angle of [121, 135, 180, 225, 239]) {
    assert.equal(labelVehicleAngle(angle), "rear", String(angle));
  }
});

test("labelVehicleAngle keeps side profiles as side", () => {
  for (const angle of [60, 90, 120, 240, 270, 300]) {
    assert.equal(labelVehicleAngle(angle), "side", String(angle));
  }
});

test("labelVehicleAngle trusts raw left/right class near side zones", () => {
  assert.equal(labelVehicleAngle(125.63, { modelAngleClass: "left" }), "side");
  assert.equal(labelVehicleAngle(200.57, { modelAngleClass: "right" }), "side");
  assert.equal(labelVehicleAngle(137.9, { modelAngleClass: "back_left" }), "rear");
});

test("summarizeVehicleAngle returns review-ready metadata", () => {
  assert.deepEqual(summarizeVehicleAngle(91.234), {
    angle_degrees: 91.23,
    proposed_label: "side",
    nearest_canonical_angle: 90,
    nearest_canonical_distance: 1.23,
    label_status: "needs_review"
  });
});
