import test from "node:test";
import assert from "node:assert/strict";

import { resolveVehicleFlowStep, VEHICLE_FLOW_URL_OPTIONS } from "../vehicleFlowNavigation.js";

test("vehicle flow url options persist the three customer journey steps", () => {
  assert.equal(VEHICLE_FLOW_URL_OPTIONS.defaultStep, 1);
  assert.equal(VEHICLE_FLOW_URL_OPTIONS.maxStep, 3);
});

test("vehicle flow falls back to step one when later steps open without a quote", () => {
  assert.equal(resolveVehicleFlowStep(2, { canOpenStepTwo: false }), 1);
  assert.equal(resolveVehicleFlowStep(3, { canOpenStepTwo: false }), 1);
});

test("vehicle flow keeps the requested step when quote results are already available", () => {
  assert.equal(resolveVehicleFlowStep(2, { canOpenStepTwo: true }), 2);
  assert.equal(resolveVehicleFlowStep(3, { canOpenStepTwo: true }), 3);
});
