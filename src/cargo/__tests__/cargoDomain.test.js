import assert from "node:assert/strict";
import test from "node:test";
import {
  CARGO_LIMIT,
  CARGO_TYPES,
  calculateQuote,
  calculateRate,
  riskOptionsFor,
  validateIssuance,
  validateQuoteInput,
} from "../cargoDomain.js";

test("update 2026 exposes sixteen cargo categories", () => {
  assert.equal(CARGO_TYPES.length, 16);
  assert.ok(CARGO_TYPES.includes("TEXTILE GARMENT"));
  assert.ok(CARGO_TYPES.includes("LIQUID CARGO CHEMICAL"));
});

test("coal is not offered for land transit", () => {
  assert.deepEqual(riskOptionsFor("COAL").map((item) => item.value), ["105", "106"]);
});

test("standard sea ICC A quote uses 0.15 percent plus policy fee", () => {
  const input = {
    cargoType: "HEAVY EQUIPMENT",
    riskType: "105",
    packing: "Non Containerized",
    condition: "ICC A 1/1/09",
    conveyance: "General Cargo",
    tsi: 1_000_000_000,
  };
  assert.equal(calculateRate(input), 0.0015);
  assert.deepEqual(calculateQuote(input), {
    rate: 0.0015,
    basePremium: 1_500_000,
    stampDuty: 10_000,
    totalPremium: 1_510_000,
  });
});

test("quote validation enforces the ten billion rupiah limit", () => {
  const errors = validateQuoteInput({
    customer: { name: "PT Uji" },
    cargoType: "MACHINERY",
    riskType: "102",
    origin: "Jakarta",
    destination: "Bandung",
    tsi: CARGO_LIMIT + 1,
    conveyance: "Truck",
    conveyanceAge: 5,
    packing: "Containerized",
    condition: "Land and Air Transit Cover B / ICC A 1/1/09",
  });
  assert.match(errors.tsi, /maksimal/i);
});

test("direct issuance requires nil claims and one supporting document", () => {
  const errors = validateIssuance({
    departureDate: "2026-09-20",
    cargoDescription: "Mesin produksi",
    transportIdentity: "B 9123 KXA",
    documentNumber: "INV-001",
    claimHistory: "ada",
    documentName: "",
  });
  assert.match(errors.claimHistory, /nihil/i);
  assert.match(errors.documentName, /dokumen/i);
});
