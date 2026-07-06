import test from "node:test";
import assert from "node:assert/strict";

import { isVehicleStnkRequirementMet } from "../vehicle/vehicleStepReadiness.js";

test("car comp internal manual step two does not require scanned STNK", () => {
  assert.equal(
    isVehicleStnkRequirementMet("carComp", {
      ui: { stnkMode: "manual" },
      stnkRead: false,
    }),
    true,
  );
});

test("car comp scan mode still requires scanned STNK", () => {
  assert.equal(
    isVehicleStnkRequirementMet("carComp", {
      ui: { stnkMode: "scan" },
      stnkRead: false,
    }),
    false,
  );
  assert.equal(
    isVehicleStnkRequirementMet("carComp", {
      ui: { stnkMode: "scan" },
      stnkRead: true,
    }),
    true,
  );
});

test("non car comp flows never require scanned STNK", () => {
  assert.equal(isVehicleStnkRequirementMet("motor", { ui: { stnkMode: "manual" }, stnkRead: false }), true);
  assert.equal(isVehicleStnkRequirementMet("carTlo", { ui: { stnkMode: "scan" }, stnkRead: false }), true);
});
