import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("multi-vehicle mode switch is only injected from the parent on step one", () => {
  const source = readFileSync(new URL("../../MotorLatestExact.tsx", import.meta.url), "utf8");

  assert.match(
    source,
    /const vehicleFlowModeAction = supportsMultiVehicleMode && step === 1 \?/,
  );
});
