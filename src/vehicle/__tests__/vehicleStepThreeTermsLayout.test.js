import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("vehicle external payment step uses fire-style terms summary groups", () => {
  const source = readFileSync(new URL("../../MotorLatestExact.tsx", import.meta.url), "utf8");

  assert.match(source, /!isMultiVehicleMode && !isInternalMode && step === 3 \?/);
  assert.match(source, /OfferSummarySection title="Ringkasan Syarat dan Ketentuan"/);
  assert.match(source, /Klausul dan\/atau Endorsement yang Melekat/);
  assert.doesNotMatch(source, /title="Ketentuan Tambahan"/);
  assert.match(source, /Tambah Perluasan Jaminan/);
  assert.match(source, /syarat dan ketentuan ditampilkan berdasarkan data penawaran/);
});
