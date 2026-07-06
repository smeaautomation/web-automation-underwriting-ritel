import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function getGuestPaymentBlock(source) {
  return source.match(/if \(step === 3 && !isInternalMode\) \{[\s\S]*?return \(([\s\S]*?)\r?\n    \);\r?\n  \}/)?.[1] || "";
}

test("multi-vehicle guest payment step keeps the policy summary attached below the action buttons", () => {
  const source = readFileSync(new URL("../MultiVehicleFlow.jsx", import.meta.url), "utf8");
  const guestPaymentBlock = getGuestPaymentBlock(source);

  assert.doesNotMatch(guestPaymentBlock, /lg:grid-cols-\[minmax\(0,1fr\)_320px\]/);
  assert.match(
    guestPaymentBlock,
    /<div className="space-y-3">\s*<div className="grid gap-3 md:grid-cols-2">[\s\S]*?Bayar Premi[\s\S]*?<\/div>\s*<PolicySummaryPanel/,
  );
  assert.doesNotMatch(source, /lg:sticky lg:top-24/);
});
