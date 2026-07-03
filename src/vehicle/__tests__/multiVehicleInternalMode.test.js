import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("MotorLatestExact passes entryMode into MultiVehicleFlow", () => {
  const source = readFileSync(new URL("../../MotorLatestExact.tsx", import.meta.url), "utf8");
  const multiVehicleCall = source.match(/<MultiVehicleFlow[\s\S]*?\/>/)?.[0] || "";

  assert.match(multiVehicleCall, /entryMode=\{entryMode\}/);
  assert.doesNotMatch(multiVehicleCall, /isInternalMode=\{isInternalMode\}/);
});
