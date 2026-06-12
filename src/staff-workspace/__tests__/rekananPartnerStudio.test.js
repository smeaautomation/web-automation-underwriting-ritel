import assert from "node:assert/strict";
import test from "node:test";

import { getPartnerStudioConfig, shouldUsePartnerStudio } from "../../portal/internal/menus/rekananPartnerStudio.js";

test("Rekanan product config routes reuse the richer PartnerConfigStudio seeds", () => {
  assert.deepEqual(getPartnerStudioConfig("life-guard"), { configId: "cfg-momo-705", family: "group-pa", initialRole: "Maker" });
  assert.deepEqual(getPartnerStudioConfig("trip-guard"), { configId: "cfg-spn-health", family: "health-group", initialRole: "Checker" });
  assert.deepEqual(getPartnerStudioConfig("edu-protect"), { configId: "cfg-edu-protect", family: "edu-group", initialRole: "Maker" });
  assert.deepEqual(getPartnerStudioConfig("travel-safe"), { configId: "cfg-momo-travel", family: "travel-group", initialRole: "Maker" });
});

test("Rekanan product config falls back safely for unknown products", () => {
  assert.equal(shouldUsePartnerStudio("life-guard"), true);
  assert.equal(shouldUsePartnerStudio("unknown"), false);
  assert.deepEqual(getPartnerStudioConfig("unknown"), { configId: "cfg-momo-705", family: "group-pa", initialRole: "Maker" });
});
