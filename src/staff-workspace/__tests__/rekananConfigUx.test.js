import assert from "node:assert/strict";
import test from "node:test";

import {
  buildWorkflowActivityLogs,
  buildStepValidationMessages,
  canAdvanceRekananWorkflow,
  getRekananEditMode,
  getStepCompletion,
  getTabTone,
} from "../../portal/internal/menus/rekanan-config/rekananConfigUx.js";

const completeForm = {
  insuredCode: "009281",
  correspondencePhone: "081234567890",
  correspondenceEmail: "admin@rekanan.co.id",
  acquisitionCode: "Perusahaan",
  hasPolicyReference: true,
  hasMasterPolicyNo: true,
  hasPksNo: false,
  masterPolicyNo: "P-MOMO-2026-001",
  pksNo: "",
  startDate: "01/07/2026",
  endDate: "30/06/2027",
  pksDocumentName: "PKS.pdf",
  pksDocumentNames: ["PKS.pdf"],
  pksDocuments: [{ name: "PKS.pdf", note: "PKS utama." }],
  coverageType: "Kecelakaan Diri",
  hasAgeLimit: true,
  ageMin: "5",
  ageMax: "65",
  ageLoadingMode: "Tidak dapat diterbitkan",
  npCriteria: "antara",
  npAMode: "Memiliki rentang minimum dan maksimum",
  currencyCode: "101 - RP.",
  hasNpAMin: true,
  hasNpAMax: true,
  hasNpBPercent: true,
  hasNpCPercent: true,
  npAMin: "10000000",
  npAMax: "50000000",
  npBPercent: "100",
  npCPercent: "10",
  riskClass: "Kelas III",
  riskExposure: "Tersebar",
  riskAppetite: "Very Low Appetite",
  riskScoring: "85",
  riskClassification: "Very Low Risk",
  premiumBasis: "Tarif premi dari nilai pertanggungan",
  baseRate: "0,124",
  fixedPremium: "",
  wordingType: "PSAKDI",
  clauses: ["Klausula 72 Jam"],
  hasPolicyFeeSetting: true,
  policyFee: "25000",
};

const completeProcessForm = {
  ...completeForm,
  product: "Life Guard",
  productCode: "705",
  insuredName: "PT MOMOTRIP AXIA INDONESIA",
  masterPolicyNo: "P-MOMO-2026-001",
  startDate: "01/01/2026",
  endDate: "01/01/2027",
  coverageType: "Kecelakaan Diri",
  riskClass: "Kelas III",
  policyFee: "5000",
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

test("Rekanan UX age bounds are optional unless enabled", () => {
  const messages = buildStepValidationMessages({ ...completeForm, hasAgeLimit: false, ageMin: "", ageMax: "" });

  assert.deepEqual(messages[1], []);
});

test("Rekanan UX policy and PKS references are optional unless enabled", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    hasPolicyReference: false,
    hasMasterPolicyNo: false,
    hasPksNo: false,
    masterPolicyNo: "",
    pksNo: "",
  });

  assert.deepEqual(messages[0], []);
});

test("Rekanan UX validates email format and coverage period order", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    correspondenceEmail: "bukan-email",
    startDate: "01/08/2026",
    endDate: "01/07/2026",
  });

  assert.deepEqual(messages[0], [
    "Format alamat email tidak valid.",
    "Tanggal mulai pertanggungan tidak boleh melebihi tanggal akhir.",
  ]);
});

test("Rekanan UX validates coverage period date format", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    startDate: "2026/08/01",
    endDate: "31/13/2026",
  });

  assert.deepEqual(messages[0], [
    "Format tanggal mulai pertanggungan harus dd-mm-yyyy.",
    "Format tanggal akhir pertanggungan harus dd-mm-yyyy.",
  ]);
});

test("Rekanan UX requires selected policy or PKS reference details", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    hasPolicyReference: true,
    hasMasterPolicyNo: true,
    hasPksNo: true,
    masterPolicyNo: "",
    pksNo: "",
  });

  assert.deepEqual(messages[0], [
    "Nomor polis induk wajib diisi.",
    "Nomor PKS wajib diisi.",
  ]);
});

test("Rekanan UX requires at least one policy reference type when accordion is enabled", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    hasPolicyReference: true,
    hasMasterPolicyNo: false,
    hasPksNo: false,
    masterPolicyNo: "",
    pksNo: "",
  });

  assert.deepEqual(messages[0], ["Pilih minimal Polis Induk atau PKS."]);
});

test("Rekanan UX optional accordions require details only when enabled", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    hasQqTambahan: true,
    qqTambahan: "",
    hasDeductible: true,
    deductible: "",
    hasAdditionalClauses: true,
    additionalClauseTitle: "",
    additionalClauseDescription: "",
    customClauses: [],
    hasSpecialTerms: true,
    specialTerms: "",
    underwritingNote: "",
    hasPolicyFeeSetting: true,
    policyFee: "",
    hasDiscountSetting: true,
    hasCommissionSetting: true,
    discountPercent: "",
    commissionPercent: "",
  });

  assert.deepEqual(messages[0], ["Daftar QQ tambahan wajib diisi."]);
  assert.deepEqual(messages[1], ["Risiko sendiri wajib diisi."]);
  assert.deepEqual(messages[2], [
    "Minimal satu klausul atau endorsemen wajib diisi.",
    "Warranty, ketentuan khusus, atau catatan underwriting wajib diisi.",
  ]);
  assert.deepEqual(messages[3], [
    "Biaya polis wajib diisi.",
    "Diskon wajib diisi jika diskon dicentang.",
    "Komisi wajib diisi jika komisi dicentang.",
  ]);
});

test("Rekanan UX requires premium calculation basis", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    premiumBasis: "",
    baseRate: "",
    fixedPremium: "",
  });

  assert.deepEqual(messages[1], ["Dasar perhitungan premi wajib dipilih."]);
});

test("Rekanan UX requires risk assessment fields", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    riskAppetite: "",
    riskScoring: "",
    riskClassification: "",
  });

  assert.deepEqual(messages[1], [
    "Risk appetite wajib dipilih.",
    "Scoring wajib diisi.",
    "Risk classification wajib dipilih.",
  ]);
});

test("Rekanan UX validates fixed premium and rate premium modes", () => {
  const fixedMessages = buildStepValidationMessages({
    ...completeForm,
    premiumBasis: "Premi nominal tetap",
    fixedPremium: "",
    baseRate: "",
  });
  const rateMessages = buildStepValidationMessages({
    ...completeForm,
    premiumBasis: "Tarif premi dari nilai pertanggungan",
    fixedPremium: "",
    baseRate: "",
  });

  assert.deepEqual(fixedMessages[1], ["Premi nominal tetap wajib diisi."]);
  assert.deepEqual(rateMessages[1], ["Tarif premi wajib diisi."]);
});

test("Rekanan UX policy fee is optional unless enabled", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    hasPolicyFeeSetting: false,
    policyFee: "",
  });

  assert.deepEqual(messages[3], []);
});

test("Rekanan UX always requires death benefit value", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    npAMode: "Setara dengan nilai tertentu",
    hasNpAMin: true,
    hasNpAMax: false,
    hasNpBPercent: false,
    hasNpCPercent: false,
    npAMin: "",
    npAMax: "",
    npBPercent: "",
    npCPercent: "",
  });

  assert.deepEqual(messages[1], ["Nilai pertanggungan meninggal dunia (A) wajib diisi."]);
});

test("Rekanan UX requires values for selected sum insured benefits", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    npAMin: "",
    npAMax: "",
    npBPercent: "",
    npCPercent: "",
  });

  assert.deepEqual(messages[1], [
    "Nilai minimum pertanggungan meninggal dunia (A) wajib diisi.",
    "Nilai maksimum pertanggungan meninggal dunia (A) wajib diisi.",
    "Persentase cacat tetap (B) terhadap A wajib diisi.",
    "Persentase biaya pengobatan (C) terhadap A wajib diisi.",
  ]);
});

test("Rekanan UX supports equivalent death benefit value", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    npAMode: "Setara dengan nilai tertentu",
    npCriteria: "setara",
    hasNpAMin: true,
    hasNpAMax: false,
    npAMin: "",
    npAMax: "",
    hasNpBPercent: false,
    hasNpCPercent: false,
  });

  assert.deepEqual(messages[1], ["Nilai pertanggungan meninggal dunia (A) wajib diisi."]);
});

test("Rekanan UX supports minimum-only death benefit value", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    npAMode: "Memiliki nilai minimum",
    npCriteria: "lebih_besar",
    hasNpAMin: true,
    hasNpAMax: false,
    npAMin: "",
    npAMax: "",
    hasNpBPercent: false,
    hasNpCPercent: false,
  });

  assert.deepEqual(messages[1], ["Nilai minimum pertanggungan meninggal dunia (A) wajib diisi."]);
});

test("Rekanan UX supports maximum-only death benefit value", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    npAMode: "Memiliki nilai maksimum",
    npCriteria: "kurang_dari",
    hasNpAMin: false,
    hasNpAMax: true,
    npAMin: "",
    npAMax: "",
    hasNpBPercent: false,
    hasNpCPercent: false,
  });

  assert.deepEqual(messages[1], ["Nilai maksimum pertanggungan meninggal dunia (A) wajib diisi."]);
});

test("Rekanan UX validates death benefit minimum does not exceed maximum", () => {
  const messages = buildStepValidationMessages({
    ...completeForm,
    npAMin: "50000000",
    npAMax: "10000000",
  });

  assert.deepEqual(messages[1], ["Nilai minimum pertanggungan meninggal dunia (A) tidak boleh melebihi nilai maksimum."]);
});

test("Rekanan UX preserves legacy death benefit criteria without explicit mode", () => {
  const { npAMode: _npAMode, ...legacyForm } = completeForm;
  const messages = buildStepValidationMessages({
    ...legacyForm,
    npCriteria: "kurang_dari",
    hasNpAMin: false,
    hasNpAMax: true,
    npAMin: "",
    npAMax: "",
    hasNpBPercent: false,
    hasNpCPercent: false,
  });

  assert.deepEqual(messages[1], ["Nilai maksimum pertanggungan meninggal dunia (A) wajib diisi."]);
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

test("Rekanan summary does not hardcode workflow activity logs", () => {
  const logs = buildWorkflowActivityLogs({ form: completeProcessForm });

  assert.deepEqual(logs, []);
});

test("Rekanan summary reads workflow activity logs from form data", () => {
  const logs = buildWorkflowActivityLogs({
    form: {
      ...completeProcessForm,
      workflowLogs: [
        {
          id: "log-1",
          actor: "ROM",
          title: "Draft konfigurasi dibuat untuk review awal.",
          timestamp: "15 Jun 2026, 10.15",
          note: "Data awal berasal dari input Maker.",
        },
        {
          actor: "",
          title: "",
          timestamp: "15 Jun 2026, 11.00",
          note: "",
        },
      ],
    },
  });

  assert.deepEqual(logs, [
    {
      id: "log-1",
      actor: "ROM",
      title: "Draft konfigurasi dibuat untuk review awal.",
      timestamp: "15 Jun 2026, 10.15",
      note: "Data awal berasal dari input Maker.",
      workflowStatus: "",
    },
  ]);
});

test("Rekanan summary accepts workflow logs with automatic actor and timestamp plus note only", () => {
  const logs = buildWorkflowActivityLogs({
    form: {
      ...completeProcessForm,
      workflowLogs: [
        {
          id: "log-auto-1",
          actor: "Checker",
          timestamp: "15 Jun 2026, 17.40",
          note: "Catatan checker untuk review konfigurasi.",
        },
      ],
    },
  });

  assert.deepEqual(logs, [
    {
      id: "log-auto-1",
      actor: "Checker",
      title: "",
      timestamp: "15 Jun 2026, 17.40",
      note: "Catatan checker untuk review konfigurasi.",
      workflowStatus: "",
    },
  ]);
});
