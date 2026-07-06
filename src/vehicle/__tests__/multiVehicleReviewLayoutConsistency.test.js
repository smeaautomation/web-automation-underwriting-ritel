import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function getGuestPaymentBlock(source) {
  return source.match(/if \(step === 3 && !isInternalMode\) \{[\s\S]*?return \(([\s\S]*?)\r?\n    \);\r?\n  \}/)?.[1] || "";
}

test("multi-vehicle guest payment review matches the single-object summary pattern while keeping vehicle details", () => {
  const source = readFileSync(new URL("../MultiVehicleFlow.jsx", import.meta.url), "utf8");
  const guestPaymentBlock = getGuestPaymentBlock(source);

  assert.match(guestPaymentBlock, /rounded-\[24px\] border border-\[#D8E1EA\] bg-\[linear-gradient\(180deg,#FBFDFF_0%,#F5F9FD_100%\)\] p-4/);
  assert.match(guestPaymentBlock, /Ringkasan Informasi Calon Pemegang Polis/);
  assert.match(guestPaymentBlock, /Ringkasan Informasi Kendaraan/);
  assert.match(guestPaymentBlock, /Ringkasan Pembayaran/);
  assert.match(guestPaymentBlock, /Detail Kendaraan Pertanggungan/);
});
