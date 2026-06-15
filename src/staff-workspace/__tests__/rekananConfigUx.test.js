import assert from "node:assert/strict";
import test from "node:test";

import {
  buildProcessReview,
  buildStepValidationMessages,
  canAdvanceRekananWorkflow,
  getRekananEditMode,
  getStepCompletion,
  getTabTone,
} from "../../portal/internal/menus/rekanan-config/rekananConfigUx.js";

const completeForm = {
  insuredCode: "009281",
  correspondenceEmail: "admin@rekanan.co.id",
  acquisitionCode: "110 - PS Perusahaan",
  masterPolicyNo: "P-MOMO-2026-001",
  startDate: "2026-07-01",
  endDate: "2027-06-30",
  pksDocumentName: "PKS.pdf",
  coverageType: "70501 - KECELAKAAN DIRI",
  ageMin: "5",
  ageMax: "65",
  npCriteria: "antara",
  currencyCode: "101 - RP.",
  npAMin: "10000000",
  riskClass: "Kelas III",
  riskExposure: "Tersebar",
  wordingType: "PSAKDI",
  clauses: ["Klausula 72 Jam"],
  policyFee: "25000",
};

const completeProcessForm = {
  ...completeForm,
  product: "Life Guard",
  productCode: "705",
  insuredName: "PT MOMOTRIP AXIA INDONESIA",
  masterPolicyNo: "P-MOMO-2026-001",
  startDate: "2026-01-01",
  endDate: "2027-01-01",
  coverageType: "70501 - KECELAKAAN DIRI",
  riskClass: "Kelas III",
  policyFee: "5000",
  stampDuty: "Sesuai STAR",
  commissionPercent: "15",
  underwritingNote: "Isian Life Guard sudah disesuaikan dengan referensi partner untuk review checker.",
};

test("Rekanan UX validation groups missing fields by tab", () => {
  const messages = buildStepValidationMessages({ ...completeForm, insuredCode: "", policyFee: "" });

  assert.deepEqual(messages[0], ["Kode tertanggung wajib diisi."]);
  assert.deepEqual(messages[3], ["Biaya polis wajib diisi."]);
});

test("Rekanan UX completion marks valid tabs complete and invalid tabs incomplete", () => {
  const completion = getStepCompletion(buildStepValidationMessages({ ...completeForm, ageMin: "", ageMax: "" }));

  assert.equal(completion[0].complete, true);
  assert.equal(completion[1].complete, false);
  assert.equal(completion[1].missingCount, 2);
});

test("Rekanan UX tab tone only shows errors after validation attempt", () => {
  const completion = getStepCompletion(buildStepValidationMessages({ ...completeForm, policyFee: "" }));

  assert.equal(getTabTone({ index: 3, activeIndex: 0, completion, validationAttempted: false }), "idle");
  assert.equal(getTabTone({ index: 3, activeIndex: 0, completion, validationAttempted: true }), "error");
  assert.equal(getTabTone({ index: 0, activeIndex: 0, completion, validationAttempted: true }), "activeComplete");
});

test("Rekanan UX active tab shows error tone after validation attempt", () => {
  const completion = getStepCompletion(buildStepValidationMessages({ ...completeForm, insuredCode: "" }));

  assert.equal(getTabTone({ index: 0, activeIndex: 0, completion, validationAttempted: true }), "activeError");
});

test("Rekanan workflow cannot advance when any tab is incomplete", () => {
  const invalidMessages = buildStepValidationMessages({ ...completeForm, insuredCode: "" });
  const validMessages = buildStepValidationMessages(completeForm);

  assert.equal(canAdvanceRekananWorkflow({ actionLabel: "Kirim ke Checker", stepValidationMessages: invalidMessages }), false);
  assert.equal(canAdvanceRekananWorkflow({ actionLabel: "Kirim ke Checker", stepValidationMessages: validMessages }), true);
  assert.equal(canAdvanceRekananWorkflow({ actionLabel: "", stepValidationMessages: validMessages }), false);
});

test("Rekanan edit mode follows Maker Checker Approver workflow", () => {
  assert.deepEqual(getRekananEditMode({ roleView: "Maker", configStatus: "Draft", detailOnly: false }), {
    canEdit: true,
    actionLabel: "Kirim ke Checker",
    modeLabel: "Editable",
  });
  assert.deepEqual(getRekananEditMode({ roleView: "Maker", configStatus: "Checker", detailOnly: false }), {
    canEdit: false,
    actionLabel: "",
    modeLabel: "Read only",
  });
  assert.deepEqual(getRekananEditMode({ roleView: "Approver", configStatus: "Approval", detailOnly: false }), {
    canEdit: false,
    actionLabel: "Setujui Rekanan",
    modeLabel: "Read only",
  });
});

test("Rekanan process review keeps the legacy review summary for Maker draft", () => {
  const review = buildProcessReview({
    form: completeProcessForm,
    productTitle: "Life Guard",
    productCode: "705",
    roleView: "Maker",
    statusLabel: "Draf",
    canSubmit: true,
  });

  assert.equal(review.readiness, 92);
  assert.equal(review.statusLabel, "DRAFT");
  assert.equal(review.roleLabel, "ROM (Maker)");
  assert.equal(review.referenceCode, "C-705-MOMO-2026-001");
  assert.equal(review.periodLabel, "2026-01-01 s/d 2027-01-01");
  assert.deepEqual(
    review.checklistItems.map((item) => [item.title, item.checked]),
    [
      ["Mapping Reviewed", true],
      ["Document Bound", true],
      ["Partner UAT", false],
      ["Sync Ready", false],
    ],
  );
  assert.equal(review.summary.beneficiary, "PT MOMOTRIP AXIA INDONESIA");
  assert.equal(review.summary.productType, "70501 - KECELAKAAN DIRI");
  assert.equal(review.summary.policyFee, "RP. 5.000");
  assert.equal(review.summary.stampDuty, "Sesuai STAR");
  assert.equal(review.summary.commission, "15%");
  assert.equal(review.summary.premiumEstimate, "RP. 150.000 - 375.000");
  assert.deepEqual(review.missingItems, ["Konfigurasi belum ditandai siap diproses."]);
  assert.equal(review.activityLogs.length, 2);
  assert.equal(review.activeNoteLabel, "Analisa Maker (ROM)");
});
