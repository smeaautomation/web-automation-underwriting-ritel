import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function getSingleVehicleGuestPaymentBlock(source) {
  return source.match(/!isMultiVehicleMode && !isInternalMode && step === 3 \? \(([\s\S]*?)\n\s*\) : null}/)?.[1] || "";
}

function getMultiVehicleGuestPaymentBlock(source) {
  return source.match(/if \(step === 3 && !isInternalMode\) \{[\s\S]*?return \(([\s\S]*?)\r?\n    \);\r?\n  \}/)?.[1] || "";
}

test("vehicle single payment step places promo code before consent and payment method", () => {
  const source = readFileSync(new URL("../../MotorLatestExact.tsx", import.meta.url), "utf8");
  const block = getSingleVehicleGuestPaymentBlock(source);

  assert.match(source, /const requiresSpauConsent = !isInternalMode;/);
  assert.match(block, /SectionCard title="Kode Promo"/);
  assert.match(block, /SectionCard title="Persetujuan SPAU Elektronik"/);
  assert.match(block, /SectionCard title="Pilih Metode Pembayaran"/);
  assert.match(block, /requiresSpauConsent \? <SectionCard title="Persetujuan SPAU Elektronik">/);
  assert.ok(block.indexOf('SectionCard title="Kode Promo"') < block.indexOf('SectionCard title="Persetujuan SPAU Elektronik"'));
  assert.ok(block.indexOf('SectionCard title="Persetujuan SPAU Elektronik"') < block.indexOf('SectionCard title="Pilih Metode Pembayaran"'));
});

test("vehicle multi payment step places promo code before consent and payment method", () => {
  const source = readFileSync(new URL("../MultiVehicleFlow.jsx", import.meta.url), "utf8");
  const block = getMultiVehicleGuestPaymentBlock(source);

  assert.match(source, /const requiresSpauConsent = !isInternalMode;/);
  assert.match(block, /SectionCard title="Kode Promo"/);
  assert.match(block, /SectionCard title="Persetujuan SPAU Elektronik"/);
  assert.match(block, /SectionCard title="Pilih Metode Pembayaran"/);
  assert.match(block, /requiresSpauConsent \? <SectionCard title="Persetujuan SPAU Elektronik">/);
  assert.ok(block.indexOf('SectionCard title="Kode Promo"') < block.indexOf('SectionCard title="Persetujuan SPAU Elektronik"'));
  assert.ok(block.indexOf('SectionCard title="Persetujuan SPAU Elektronik"') < block.indexOf('SectionCard title="Pilih Metode Pembayaran"'));
});

test("multi-vehicle policy form keeps promo code state on step three", () => {
  const source = readFileSync(new URL("../multiVehiclePolicyForm.js", import.meta.url), "utf8");

  assert.match(source, /promoCode: ""/);
});
