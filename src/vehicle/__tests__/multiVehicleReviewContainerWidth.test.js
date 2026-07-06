import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("multi-vehicle step three uses the shared main content width instead of a wider special-case container", () => {
  const source = readFileSync(new URL("../../MotorLatestExact.tsx", import.meta.url), "utf8");

  assert.doesNotMatch(
    source,
    /isMultiVehicleMode && step === 3 && !isInternalMode \? "mx-auto mt-6 max-w-\[1280px\] px-4 pb-12 md:px-6"/,
  );
});
