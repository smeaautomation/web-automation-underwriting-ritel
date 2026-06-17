import assert from "node:assert/strict";
import test from "node:test";

import { shouldUsePartnerStudio } from "../../portal/internal/menus/rekananPartnerStudio.js";

test("Rekanan product config stays on the lightweight Rekanan workflow", () => {
  assert.equal(shouldUsePartnerStudio("life-guard"), false);
  assert.equal(shouldUsePartnerStudio("trip-guard"), false);
  assert.equal(shouldUsePartnerStudio("edu-protect"), false);
  assert.equal(shouldUsePartnerStudio("travel-safe"), false);
  assert.equal(shouldUsePartnerStudio("unknown"), false);
});
